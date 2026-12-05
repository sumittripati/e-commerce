import express from "express";
import pool from "../../../src/config/db";
import { redisClient } from "../../../src/config/redis";
import errorMiddleware from "../../../src/middlewares/errorMiddleware";
import notFound from "../../../src/middlewares/notFound";
import { rateLimitMiddleware } from "../../../src/middlewares/rate-limit.middleware";
import productRoutes from "../../../src/product/routes/product.routes";
import internalRoutes from "../../../src/product/routes/product.internal.routes";

const app = express();
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
app.use(express.json());

app.get("/health/live", (_req, res) => {
  res.json({ status: "ok", service: "product-service" });
});

app.get("/health/ready", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    if (process.env.RATE_LIMIT_ENABLED === "false" || redisClient.isReady) {
      return res.json({ status: "ready", service: "product-service" });
    }
  } catch {
    // Report dependency failure as a readiness failure.
  }
  return res.status(503).json({ status: "not_ready", service: "product-service" });
});

app.use(["/products", "/api/products"], rateLimitMiddleware, productRoutes);
app.use("/internal/products", internalRoutes);
app.use(notFound);
app.use(errorMiddleware);

export default app;
