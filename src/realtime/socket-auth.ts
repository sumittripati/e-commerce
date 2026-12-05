import type { Socket } from "socket.io";
import { verifyAccessToken } from "../config/jwt";
import type { ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData } from "./socket.types";

type ShopFlowSocket = Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;

export async function authenticateSocket(
  socket: ShopFlowSocket,
  next: (error?: Error) => void
): Promise<void> {
  const token = socket.handshake.auth?.token;
  if (typeof token !== "string" || !token) {
    next(new Error("Authentication required"));
    return;
  }

  try {
    const user = await verifyAccessToken(token);
    socket.data.userId = user.id;
    next();
  } catch {
    next(new Error("Invalid or expired token"));
  }
}
