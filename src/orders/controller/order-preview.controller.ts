import type { Request, Response } from "express";

import { localProductClient } from "../../clients/local-product.client";
import { previewOrderService } from "../services/order-preview.service";

export async function previewOrderController(
    req: Request,
    res: Response
) {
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

        const result = await previewOrderService(
            { productId, quantity },
            localProductClient
        );

        if (result.status === "PRODUCT_NOT_FOUND") {
            return res.status(404).json(result);
        }

        if (result.status === "INSUFFICIENT_STOCK") {
            return res.status(409).json(result);
        }

        return res.status(200).json(result);

    } catch (error) {

        return res.status(500).json({
            message: "Internal server error"
        });
    }
}