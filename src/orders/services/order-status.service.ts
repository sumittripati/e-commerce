
import pool from "../../config/db";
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

    await client.query(
      `
        UPDATE orders
        SET status = $1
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

  // Best-effort live update after successful commit.
  emitOrderStatus(event);

  return event;
}