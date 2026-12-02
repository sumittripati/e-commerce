import type { Request, Response } from "express";

import { localProductClient } from "../../clients/local-product.client";
import { previewOrderService } from "../services/order-preview.service";
import { ProductReader } from "../types/product-reader";
import { httpProductClient } from "../../clients/http-product.client";



const productReader: ProductReader =
    process.env.PRODUCT_COMMUNICATION === "http"
        ? httpProductClient
        : localProductClient;

export async function previewOrderController(
    req: Request,
    res: Response
) {
    console.log("product service")
    try {

        const { productId, quantity } = req.body ?? {};

        if (
            typeof productId !== "string" ||
            !/^[1-9]\d*$/.test(productId) ||
            !Number.isSafeInteger(quantity) ||
            quantity <= 0
        ) {
            return res.status(400).json({
                message: "Invalid preview input"
            });
        }

        // const result = await previewOrderService(
        //     { productId, quantity },
        //     localProductClient
        // );
        const result = await previewOrderService({ productId, quantity },productReader);
        console.log("product service", result)
        if (result.status === "PRODUCT_NOT_FOUND") {
            return res.status(404).json(result);
        }

        if (result.status === "INSUFFICIENT_STOCK") {
            return res.status(409).json(result);
        }

        return res.status(200).json(result);

    } catch (error) {

    if (
        error instanceof Error &&
        error.message === "PRODUCT_SERVICE_UNAVAILABLE"
    ) {
        return res.status(503).json({
            message: "Product service unavailable"
        });
    }

    return res.status(500).json({
        message: "Internal server error"
    });
}
}