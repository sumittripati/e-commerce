import "dotenv/config";
import { createClient } from "redis";

export const redisClient = createClient({
  url: process.env.REDIS_URL || "redis://127.0.0.1:6379",
  disableOfflineQueue: true,
  socket: { connectTimeout: 5000 },
});

redisClient.on("error", (error) => console.error("Redis error:", error.message));

export async function connectRedis(): Promise<void> {
  if (!redisClient.isOpen) await redisClient.connect();
}

export async function closeRedis(): Promise<void> {
  if (redisClient.isOpen) redisClient.destroy();
}
