import express from "express";
const app = express();
import pool from './config/db'
import productRouter from "./product/routes/product.routes";
import userRouter from "./users/routes/user.routes";
import orderRouter from './orders/routes/order.routes'
import notFound from "./middlewares/notFound";
import errorMiddleware from "./middlewares/errorMiddleware";
import logger from "./middlewares/logor";
import cacheDemoRouter from "./routes/cache-demo.routes";
import { rateLimitMiddleware } from "./middlewares/rate-limit.middleware";
import { dependencyErrorMiddleware } from "./middlewares/dependency-error.middleware";
import { failureInjectionMiddleware } from "./middlewares/failure-injection.middleware";
// Middleware
app.use(logger)
app.use(express.json());
app.use(cacheDemoRouter);
app.use("/api/products", rateLimitMiddleware);
app.use(failureInjectionMiddleware);


//cors


app.use((req, res, next) => {

    res.setHeader(
        "X-Instance-ID",
        process.env.INSTANCE_ID || "default"
    );

    next();
});

app.get('',(req, res)=>{
   res.status(200).json({success: true, message: "backend is runnig successfully"});
})

app.get('/db/health', async (req, res)=>{
   try {
        await pool.query('SELECT 1')
        res.status(200).json({
            success: true,
            message: "Database connected successfully"
        })
    } catch (error) {
        res.status(503).json({
            success: false,
            message: 'Database connection failed'
        });
    }
})

app.get("/health", (_req, res) => {
    console.log("instance", process.env.INSTANCE_ID)
    console.log("PORT", process.env.PORT)

  res.status(200).json({
    status: "ok",
    service: "shopflow-api",
    instanceId: process.env.INSTANCE_ID ?? "shopflow-default",
    pid: process.pid,
    port: Number(process.env.PORT ?? 5000),
  });
});

// Liveness
app.get("/api/health/live", (_req, res) => {
  return res.status(200).json({
    status: "alive",
    instanceId: process.env.INSTANCE_ID ?? "default",
    pid: process.pid,
  });
});

// Readiness
app.get("/health/ready", async (_req, res) => {
  try {
    await pool.query("SELECT 1");

    return res.status(200).json({
      status: "ready",
      instanceId: process.env.INSTANCE_ID ?? "default",
      database: "connected",
    });
  } catch {
    return res.status(503).json({
      status: "not_ready",
      instanceId: process.env.INSTANCE_ID ?? "default",
      database: "unavailable",
    });
  }
});

app.get('/api', (req, res) => {
    res.status(200).json({ message: "hello world" });
});

// routes
app.use('/api/products', productRouter)
app.use("/api/users", userRouter);
app.use('/api/orders', orderRouter)

app.use(notFound)
app.use(errorMiddleware)
app.use(dependencyErrorMiddleware);

export default app