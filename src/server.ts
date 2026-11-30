import dotenv from 'dotenv'
dotenv.config()
import app from './app'
import pool from './config/db';
import { connectRedis, redisClient } from './config/redis';

const PORT = process.env.PORT || 5001;

let shuttingDown = false;

// Start HTTP server only once
const server = app.listen(PORT, () => {
    console.log(
        `ShopFlow ${process.env.INSTANCE_ID ?? "default"} ` +
        `running on port ${PORT}, PID ${process.pid}`
    );
});

// Redis connection in background
connectRedis();

async function shutdown(signal: string) {
    if (shuttingDown) return;

    shuttingDown = true;

    console.log(`Received ${signal}. Shutting down...`);

    try {
        // 1. Close HTTP server
        await new Promise<void>((resolve, reject) => {
            server.close((error) => {
                if (error) reject(error);
                else resolve();
            });
        });

        console.log("HTTP server closed");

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

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
