import express from "express";

import productRoutes from
  "../../../src/product/routes/product.routes";

const app = express();

app.use(express.json());

app.get("/health/live", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "product-service",
  });
});

app.use("/products", productRoutes);

export default app;