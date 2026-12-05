import type { Request, Response } from "express";
import { localProductClient } from "../../clients/local-product.client";
import { httpProductClient } from "../../clients/http-product.client";
import { previewOrderService } from "../services/order-preview.service";
import { parseId } from "../../product/validation/validation";

export async function previewOrderController(req: Request, res: Response) {
  const { productId, quantity } = req.body ?? {};
  const id = parseId(productId);
  if (!id || !Number.isSafeInteger(quantity) || quantity <= 0 || quantity > 2147483647) {
    return res.status(400).json({ message: "Invalid preview input" });
  }

  const reader = process.env.PRODUCT_COMMUNICATION === "http" ? httpProductClient : localProductClient;
  const result = await previewOrderService({ productId: id, quantity }, reader);
  if (result.status === "PRODUCT_NOT_FOUND") return res.status(404).json(result);
  if (result.status === "INSUFFICIENT_STOCK") return res.status(409).json(result);
  return res.json(result);
}
