import type {
  Request,
  Response,
  NextFunction,
} from "express";
import { orderTrackingService } from "../services/order-tracking.service";

const POLL_INTERVAL_MS = 1000;
const MAX_WAIT_MS = 20000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) =>
    setTimeout(resolve, ms)
  );
}

export async function waitForOrderStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Use existing JWT req.authUser typing.
    const userId = req.authUser!.id;
    const orderId = String(req.params.id);
    const previousStatus = String(
      req.query.since ?? ""
    );

    const initial =
      await orderTrackingService.getStatus(
        orderId,
        userId
      );

    if (!initial) {
      res.status(404).json({
        message: "Order not found",
      });
      return;
    }

    res.setHeader("Cache-Control", "no-store");

    if (
      !previousStatus ||
      initial.status !== previousStatus
    ) {
      res.status(200).json(initial);
      return;
    }

    const deadline = Date.now() + MAX_WAIT_MS;

    while (Date.now() < deadline) {
      if (res.destroyed) {
        return;
      }

      await sleep(POLL_INTERVAL_MS);
      if (res.destroyed) return;

      const current =
        await orderTrackingService.getStatus(
          orderId,
          userId
        );

      if (!current) {
        res.status(404).json({
          message: "Order not found",
        });
        return;
      }

      if (current.status !== previousStatus) {
        res.status(200).json(current);
        return;
      }
    }

    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
