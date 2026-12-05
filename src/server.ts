
import dotenv from "dotenv";
dotenv.config();

import { createServer } from "node:http";
import app from "./app";
import pool from "./config/db";

import {
  connectRedis,
  redisClient,
} from "./config/redis";

import {
  initializeSocketIO,
  type ShopFlowIO,
} from "./realtime/socket.server";

const PORT = Number(process.env.PORT || 5001);

// Create HTTP server only once
const httpServer = createServer(app);

let io: ShopFlowIO | null = null;
let shuttingDown = false;

// Start server
async function start(): Promise<void> {

  // 1. Connect Redis
  await connectRedis();

  // 2. Initialize Socket.IO with Redis adapter
  io = await initializeSocketIO(httpServer);

  // 3. Start HTTP server
  httpServer.listen(PORT, () => {
    console.log(
      `ShopFlow ${process.env.INSTANCE_ID ?? "default"} ` +
      `+ Socket.IO running on port ${PORT}, ` +
      `PID ${process.pid}`
    );
  });
}

// Graceful shutdown
async function shutdown(signal: string): Promise<void> {

  if (shuttingDown) return;

  shuttingDown = true;

  console.log(`Received ${signal}. Shutting down...`);

  try {

    // 1. Close Socket.IO and HTTP server
    if (io) {
      await io.close();

      console.log("Socket.IO and HTTP server closed");
    } else if (httpServer.listening) {
      await new Promise<void>((resolve, reject) => {
        httpServer.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });

      console.log("HTTP server closed");
    }

    // 2. Close PostgreSQL
    await pool.end();

    console.log("PostgreSQL pool closed");

    // 3. Close Redis
    if (redisClient.isReady) {
      await redisClient.quit();
    } else if (redisClient.isOpen) {
      redisClient.destroy();
    }

    console.log("Redis connection closed");

    process.exitCode = 0;

  } catch (error) {

    console.error("Shutdown failed:", error);

    process.exitCode = 1;
  }
}

// Shutdown signals
process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

// Start application only once
start().catch((error) => {
  console.error("ShopFlow startup failed:", error);

  process.exit(1);
});

