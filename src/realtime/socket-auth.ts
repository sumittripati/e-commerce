import type { Socket } from "socket.io";

import {
  jwtVerify,
} from "jose";

import type {
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData,
} from "./socket.types";

type ShopFlowSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

const secret = process.env.JWT_SECRET;

if (!secret) {
  throw new Error("JWT_SECRET is required");
}

const secretKey = new TextEncoder().encode(
  secret
);

export async function authenticateSocket(
  socket: ShopFlowSocket,
  next: (error?: Error) => void
): Promise<void> {
  try {
    const token =
      socket.handshake.auth?.token;

    if (
      typeof token !== "string" ||
      !token
    ) {
      return next(
        new Error("Authentication required")
      );
    }

    const { payload } = await jwtVerify(
      token,
      secretKey,
      {
        // Add your existing Day 25 issuer,
        // audience and algorithm restrictions.
      }
    );

    if (
      typeof payload.sub !== "string" ||
      !/^[1-9]\d*$/.test(payload.sub)
    ) {
      return next(
        new Error("Invalid user identity")
      );
    }

    socket.data.userId = payload.sub;

    next();
  } catch {
    next(
      new Error("Invalid or expired token")
    );
  }
}