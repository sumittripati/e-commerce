import "dotenv/config";
import { createServer } from "node:http";
import app from "./app";
import pool from "./config/db";
import { closeRedis, connectRedis } from "./config/redis";
import { closeRedisSocketAdapter } from "./realtime/redis-socket.adapter";
import { initializeSocketIO, type ShopFlowIO } from "./realtime/socket.server";

const port = Number(process.env.PORT || 5001);
const httpServer = createServer(app);
let io: ShopFlowIO | undefined;
let shuttingDown = false;

async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;

  // Close long-lived SSE connections even when clients stay subscribed.
  const deadline = setTimeout(() => httpServer.closeAllConnections(), 5000);
  deadline.unref();

  try {
    await io?.close();
  } finally {
    clearTimeout(deadline);
    closeRedisSocketAdapter();
    await closeRedis();
    await pool.end();
  }
}

function stop(error?: unknown) {
  if (error) {
    console.error("ShopFlow server failed:", error);
    process.exitCode = 1;
  }
  void shutdown().catch((shutdownError) => {
    console.error("ShopFlow shutdown failed:", shutdownError);
    process.exitCode = 1;
  });
}

async function start() {
  if (process.env.REDIS_ENABLED !== "false" || process.env.RATE_LIMIT_ENABLED !== "false") {
    void connectRedis().catch((error) => {
      if (!shuttingDown) console.error("Redis startup failed:", error);
    });
  }
  io = await initializeSocketIO(httpServer);
  if (shuttingDown) {
    await io.close();
    return;
  }

  httpServer.once("error", stop);
  httpServer.listen(port, () => console.log(`ShopFlow listening on ${port}`));
}

process.once("SIGINT", () => stop());
process.once("SIGTERM", () => stop());
start().catch((error) => { if (!shuttingDown) stop(error); });
