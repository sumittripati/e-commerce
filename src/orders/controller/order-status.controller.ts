import type {
  Request,
  Response,
  NextFunction,
} from "express";



import type {
  OrderStatus,
} from "../../realtime/socket.types";
import { updateOrderStatus } from "../services/order-status.service";

const allowedStatuses = new Set([
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
]);

export async function changeOrderStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const orderId = String(req.params.id);
    const status = req.body?.status;

    if (
      typeof status !== "string" ||
      !allowedStatuses.has(status)
    ) {
      res.status(400).json({
        message: "Invalid status",
      });
      return;
    }

    const event = await updateOrderStatus(
      orderId,
      status as OrderStatus
    );

    res.status(200).json({
      message: "Order status updated",
      order: event,
    });
  } catch (error) {
    next(error);
  }
}