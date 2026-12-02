import dotenv from 'dotenv'
dotenv.config()
import express from "express";

import pool from "../config/db";
const app = express();
import productInternalRoutes from "../product/routes/product.internal.routes";

app.use(express.json());

app.use("/internal/products", productInternalRoutes);

app.get("/labs/health/live", (req, res) => {
    res.json({
        status: "ok",
        service: "product-http-lab"
    });
});

const PORT = 6001;

const server = app.listen(PORT, "127.0.0.1", () => {
    console.log(`Product HTTP Lab running on ${PORT}`);
});

function shutdown() {
    server.close(async () => {
        await pool.end();
        process.exit(0);
    });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);