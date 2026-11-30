import "dotenv/config";
import { createClient } from "redis";

export const redisClient = createClient({
    url: process.env.REDIS_URL,

    disableOfflineQueue: true,

    socket: {
        connectTimeout: 5000,

        reconnectStrategy: (retries) => {
            if (retries > 5) {
                return new Error("Redis reconnect limit exceeded");
            }

            return Math.min(retries * 100, 2000);
        }
    }
});

redisClient.on("error", (error) => {
    console.error("Redis error:", error.message);
});

redisClient.on("ready", () => {
    console.log("Redis ready");
});

redisClient.on("reconnecting", () => {
    console.log("Redis reconnecting...");
});

export async function connectRedis() {
    try {
        if (!redisClient.isOpen) {
            await redisClient.connect();
        }
    } catch (error) {
        console.error("Redis connection failed:", error);
        throw error;
    }
}