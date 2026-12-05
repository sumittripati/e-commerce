import type {
  Request,
  Response,
  NextFunction,
} from "express";
import { orderTrackingService } from "../services/order-tracking.service";

const STATUS_CHECK_MS = 1000;
const HEARTBEAT_MS = 15000;

export async function streamOrderStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const userId = req.authUser!.id;
  const orderId = String(req.params.id);

  try {
    const initial =
      await orderTrackingService.getStatus(
        orderId,
        userId
      );
    if (res.destroyed) return;

    if (!initial) {
      res.status(404).json({
        message: "Order not found",
      });
      return;
    }

    res.status(200);

    res.setHeader(
      "Content-Type",
      "text/event-stream; charset=utf-8"
    );

    res.setHeader(
      "Cache-Control",
      "no-cache, no-transform"
    );

    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    res.flushHeaders();

    let closed = false;
    let lastStatus = initial.status;
    let checking = false;

    function sendEvent(
      eventName: string,
      data: unknown
    ): void {
      if (closed || res.destroyed) return;

      res.write(`event: ${eventName}\n`);
      res.write(
        `data: ${JSON.stringify(data)}\n\n`
      );
    }

    sendEvent("order.status", initial);

    const heartbeat = setInterval(() => {
      if (!closed) {
        res.write(": heartbeat\n\n");
      }
    }, HEARTBEAT_MS);

    const statusTimer = setInterval(async () => {
      if (closed || checking) return;

      checking = true;

      try {
        const current =
          await orderTrackingService.getStatus(
            orderId,
            userId
          );

        if (!current) {
          sendEvent("order.deleted", {
            orderId,
          });

          cleanup();
          res.end();
          return;
        }

        if (current.status !== lastStatus) {
          lastStatus = current.status;

          sendEvent("order.status", current);
        }
      } catch (error) {
        console.error("SSE status error:", error);

        sendEvent("order.error", {
          message: "Temporary tracking error",
        });
      } finally {
        checking = false;
      }
    }, STATUS_CHECK_MS);

    function cleanup(): void {
      if (closed) return;

      closed = true;

      clearInterval(heartbeat);
      clearInterval(statusTimer);
    }

    res.on("close", cleanup);
  } catch (error) {
    next(error);
  }
}
