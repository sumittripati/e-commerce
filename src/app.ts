import express from "express";
import pool from "./config/db";
import { redisClient } from "./config/redis";
import { isRedisSocketAdapterReady } from "./realtime/redis-socket.adapter";
import productRouter from "./product/routes/product.routes";
import userRouter from "./users/routes/user.routes";
import orderRouter from "./orders/routes/order.routes";
import authRouter from "./modules/auth/auth.routes";
import notFound from "./middlewares/notFound";
import errorMiddleware from "./middlewares/errorMiddleware";
import logger from "./middlewares/logor";
import cacheDemoRouter from "./routes/cache-demo.routes";
import { rateLimitMiddleware } from "./middlewares/rate-limit.middleware";
import { dependencyErrorMiddleware } from "./middlewares/dependency-error.middleware";
import { failureInjectionMiddleware } from "./middlewares/failure-injection.middleware";

const app = express();
const instanceId = process.env.INSTANCE_ID ?? "default";
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);

app.use(logger);
app.use(express.json());
app.use((_req, res, next) => {
  res.setHeader("X-Instance-ID", instanceId);
  next();
});
if (process.env.NODE_ENV !== "production") app.use(cacheDemoRouter);
app.use(failureInjectionMiddleware);

app.get("/", (_req, res) => {
  res.json({ success: true, message: "Backend is running" });
});

app.get("/db/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ success: true, message: "Database connected successfully" });
  } catch {
    res.status(503).json({ success: false, message: "Database connection failed" });
  }
});

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "shopflow-api",
    instanceId,
    pid: process.pid,
    port: Number(process.env.PORT || 5001),
  });
});

app.get("/api/health/live", (_req, res) => {
  res.json({ status: "alive", instanceId, pid: process.pid });
});

app.get("/health/ready", async (_req, res) => {
  let databaseReady = false;
  try {
    await pool.query("SELECT 1");
    databaseReady = true;
  } catch {
    // Report dependency failure as a readiness failure.
  }

  const redisReady =
    (process.env.RATE_LIMIT_ENABLED === "false" || redisClient.isReady) &&
    (process.env.REDIS_SOCKET_ADAPTER_ENABLED === "false" || isRedisSocketAdapterReady());
  const ready = databaseReady && redisReady;

  res.status(ready ? 200 : 503).json({
    status: ready ? "ready" : "not_ready",
    instanceId,
    database: databaseReady ? "connected" : "unavailable",
    redis: redisReady ? "ready" : "unavailable",
  });
});

app.get("/api", (_req, res) => {
  res.json({ message: "hello world" });
});

app.use("/api/products", rateLimitMiddleware, productRouter);
app.use("/api/auth", rateLimitMiddleware, authRouter);
app.use("/api/users", userRouter);
app.use("/api/orders", orderRouter);
app.use(notFound);
app.use(dependencyErrorMiddleware);
app.use(errorMiddleware);

export default app;
