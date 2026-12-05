
import { Server } from "socket.io";
import type { Server as HttpServer } from "node:http";

import { authenticateSocket } from "./socket-auth";

// NEW CHANGE 1: Import Redis adapter
import { setupRedisSocketAdapter } from "./redis-socket.adapter";

import type {
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData,
  OrderStatusEvent,
} from "./socket.types";

import { findOrderTracking } from "../orders/repositories/order-tracking.repository";
import { parseId } from "../product/validation/validation";

export type ShopFlowIO = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

let ioInstance: ShopFlowIO | null = null;

function roomForOrder(orderId: string): string {
  return `order:${orderId}`;
}

// NEW CHANGE 2: Async function and Promise return type
export async function initializeSocketIO(
  httpServer: HttpServer
): Promise<ShopFlowIO> {

  if (ioInstance) {
    throw new Error("Socket.IO already initialized");
  }

  const io: ShopFlowIO = new Server(httpServer, {
    path: "/socket.io",
    cors: {
      origin:
        process.env.FRONTEND_ORIGIN ??
        "http://localhost:3000",
      methods: ["GET", "POST"],
    },
  });

  // NEW CHANGE 3: Initialize Redis Socket Adapter
  if (process.env.REDIS_SOCKET_ADAPTER_ENABLED !== "false") {
    await setupRedisSocketAdapter(io);
  }

  // Existing authentication middleware
  io.use(authenticateSocket);

  io.on("connection", (socket) => {
    console.log({
      event: "socket-connected",
      socketId: socket.id,
      userId: socket.data.userId,
    });

    socket.on(
      "order:subscribe",
      async (payload, callback) => {
        if (typeof callback !== "function") return;
        try {
          const orderId = parseId(payload?.orderId);

          if (
            !orderId
          ) {
            callback({
              ok: false,
              message: "Invalid order ID",
            });
            return;
          }

          const order = await findOrderTracking(
            orderId,
            socket.data.userId
          );

          if (!order) {
            callback({
              ok: false,
              message: "Order not found",
            });
            return;
          }

          await socket.join(roomForOrder(orderId));

          callback({
            ok: true,
            status: order.status as OrderStatusEvent["status"],
          });

          console.log({
            event: "order-room-joined",
            userId: socket.data.userId,
            orderId,
          });

        } catch (error) {
          console.error(
            "Order subscription error:",
            error
          );

          callback({
            ok: false,
            message: "Subscription failed",
          });
        }
      }
    );

    socket.on(
      "order:unsubscribe",
      async (payload, callback) => {
        if (typeof callback !== "function") return;
        const orderId = parseId(payload?.orderId);

        if (
          !orderId
        ) {
          callback({
            ok: false,
            message: "Invalid order ID",
          });
          return;
        }

        await socket.leave(roomForOrder(orderId));

        callback({ ok: true });
      }
    );

    socket.on("disconnect", (reason) => {
      console.log({
        event: "socket-disconnected",
        socketId: socket.id,
        reason,
      });
    });
  });

  ioInstance = io;

  return io;
}

export function emitOrderStatus(
  event: OrderStatusEvent
): void {

  if (!ioInstance) {
    console.warn(
      "Socket.IO unavailable; live update skipped"
    );
    return;
  }

  ioInstance
    .to(roomForOrder(event.orderId))
    .emit("order:status", event);
}

// export function emitOrderStatus(
//   event: OrderStatusEvent
// ): void {
//   if (!ioInstance) {
//     console.warn(
//       "Socket.IO unavailable"
//     );

//     return;
//   }

//   ioInstance
//     .to(`order:${event.orderId}`)
//     .emit("order:status", event);
// }
