import "dotenv/config";

import app from "./app";
import pool from "../../../src/config/db";
import { closeRedis, connectRedis } from "../../../src/config/redis";



const port = Number(
  process.env.PRODUCT_SERVICE_PORT ?? 6001
);
console.log("port",port)
// async function start(): Promise<void> {
//   await pool.query("SELECT 1");

//   await connectRedis();

//   const server = app.listen(
//     port,
//     "127.0.0.1",
//     () => {
//       console.log(
//         `Product Service running on ${port}`
//       );
//     }
//   );

//   async function shutdown() {
//     server.close(async () => {
//       await closeRedis();
//       await pool.end();
//       process.exit(0);
//     });
//   }

//   process.on("SIGINT", () => {
//     void shutdown();
//   });

//   process.on("SIGTERM", () => {
//     void shutdown();
//   });
// }

async function start(): Promise<void> {
    console.log("1. Starting Product Service...");

    await pool.query("SELECT 1");
    console.log("2. PostgreSQL connected");

    const server = app.listen(
        port,
        "127.0.0.1",
        () => {
            console.log(
                `3. Product Service running on ${port}`
            );
        }
    );

    // Redis background mein connect hoga
    void connectRedis().then((isReady) => {
        console.log("Redis ready status:", isReady);
    }).catch((error) => {
        console.error("Redis connection failed:", error);
    });

    async function shutdown() {
        server.close(async () => {
            try {
                await closeRedis();
                await pool.end();
                console.log("Product Service stopped");
            } finally {
                process.exit(0);
            }
        });
    }

    process.on("SIGINT", () => void shutdown());
    process.on("SIGTERM", () => void shutdown());
}
start().catch(error => {
  console.error(error);
  process.exit(1);
});