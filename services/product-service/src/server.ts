import "dotenv/config";
import app from "./app";
import pool from "../../../src/config/db";
import { closeRedis, connectRedis } from "../../../src/config/redis";

const port = Number(process.env.PRODUCT_SERVICE_PORT || 6001);
const host = process.env.PRODUCT_SERVICE_HOST || "127.0.0.1";
let shuttingDown = false;

async function start() {
  await pool.query("SELECT 1");
  void connectRedis().catch((error) => console.error("Redis startup failed:", error));

  const server = app.listen(port, host, () => {
    console.log(`Product service listening on ${host}:${port}`);
  });

  function shutdown() {
    if (shuttingDown) return;
    shuttingDown = true;
    server.close(async () => {
      await closeRedis();
      await pool.end();
    });
  }

  server.once("error", (error) => {
    console.error("Product service listener failed:", error);
    process.exitCode = 1;
    shutdown();
  });
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

start().catch(async (error) => {
  console.error("Product service startup failed:", error);
  process.exitCode = 1;
  await pool.end();
});
