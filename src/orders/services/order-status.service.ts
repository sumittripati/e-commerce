
import pool from "../../config/db";
import { invalidateProductCache } from "../../product/repositories/product-cacheSrvice.repository";
import {
  emitOrderStatus,
} from "../../realtime/socket.server";

import type {
  OrderStatus,
  OrderStatusEvent,
} from "../../realtime/socket.types";

const allowedTransitions: Record<
  OrderStatus,
  OrderStatus[]
> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

const validStatuses = new Set<OrderStatus>([
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
]);

export class InvalidOrderTransitionError
  extends Error {
  readonly statusCode = 409;
}

export class OrderNotFoundError
  extends Error {
  readonly statusCode = 404;
}

export async function updateOrderStatus(
  orderId: string,
  nextStatus: OrderStatus
): Promise<OrderStatusEvent> {
  if (
    !/^[1-9]\d*$/.test(orderId) ||
    !validStatuses.has(nextStatus)
  ) {
    throw new Error("Invalid order status input");
  }

  const client = await pool.connect();

  let committed = false;
  let event: OrderStatusEvent;
  let restoredProducts: string[] = [];

  try {
    await client.query("BEGIN");

    const result = await client.query<{
      status: OrderStatus;
    }>(
      `
        SELECT status
        FROM orders
        WHERE id = $1
        FOR UPDATE
      `,
      [orderId]
    );

    if (result.rowCount === 0) {
      throw new OrderNotFoundError(
        "Order not found"
      );
    }

    const currentStatus =
      result.rows[0].status;

    if (
      !allowedTransitions[
        currentStatus
      ].includes(nextStatus)
    ) {
      throw new InvalidOrderTransitionError(
        `Cannot change ${currentStatus} to ${nextStatus}`
      );
    }

    if (nextStatus === "CANCELLED") {
      const items = await client.query<{ product_id: string; quantity: number }>(
        "SELECT product_id, quantity FROM order_items WHERE order_id = $1 ORDER BY product_id",
        [orderId]
      );
      for (const item of items.rows) {
        const restored = await client.query(
          "UPDATE products SET stock = stock + $1 WHERE id = $2 AND stock <= 2147483647 - $1",
          [item.quantity, item.product_id]
        );
        if (restored.rowCount !== 1) {
          throw new InvalidOrderTransitionError("Cancelling this order would exceed the stock limit");
        }
      }
      restoredProducts = items.rows.map((item) => item.product_id);
    }

    await client.query(
      `
        UPDATE orders
        SET status = $1, updated_at = NOW()
        WHERE id = $2
      `,
      [nextStatus, orderId]
    );

    event = {
      orderId,
      status: nextStatus,
      occurredAt: new Date().toISOString(),
    };

    await client.query("COMMIT");
    committed = true;
  } catch (error) {
    if (!committed) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error(
          "Order status rollback failed:",
          rollbackError
        );
      }
    }

    throw error;
  } finally {
    client.release();
  }

  await Promise.all(restoredProducts.map(invalidateProductCache));
  emitOrderStatus(event);

  return event;
}
