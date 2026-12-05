import type { Request, Response } from "express";
import * as productService from "../services/product.service";
import { listProducts } from "../services/product-list.service";
import { decodeCursor, parsePositiveLimit } from "../utils/product-pagination";
import { parseId } from "../validation/validation";
import { AppError } from "../../utils/AppError";

const PRICE = /^\d{1,10}(\.\d{1,2})?$/;

function optionalString(value: unknown, name: string): string | null {
  if (value === undefined) return null;
  if (typeof value !== "string" || value.length > 150) {
    throw new AppError(`Invalid ${name}`, 400);
  }
  return value;
}

function validRange(min: string | null, max: string | null): boolean {
  return (min === null || PRICE.test(min)) &&
    (max === null || PRICE.test(max)) &&
    (min === null || max === null || Number(min) <= Number(max));
}

function productId(req: Request): string {
  const id = parseId(req.params.id);
  if (!id) throw new AppError("Invalid product ID", 400);
  return id;
}

export async function getProductController(req: Request, res: Response) {
  const limit = parsePositiveLimit(req.query.limit);
  const sort = req.query.sort ?? "newest";
  if (sort !== "newest" && sort !== "oldest") throw new AppError("Invalid sort", 400);

  const minPrice = optionalString(req.query.minPrice, "minPrice");
  const maxPrice = optionalString(req.query.maxPrice, "maxPrice");
  if (!validRange(minPrice, maxPrice)) throw new AppError("Invalid price range", 400);
  const search = optionalString(req.query.search, "search");

  const rawCursor = req.query.cursor;
  if (rawCursor !== undefined && typeof rawCursor !== "string") {
    throw new AppError("Invalid cursor", 400);
  }
  const cursor = rawCursor === undefined ? null : decodeCursor(rawCursor);
  if (cursor && (cursor.sort !== sort || cursor.minPrice !== minPrice ||
      cursor.maxPrice !== maxPrice || cursor.search !== search)) {
    throw new AppError("Cursor does not match filters", 400);
  }

  res.json(await listProducts({ limit, sort, minPrice, maxPrice, search, cursor }));
}

export async function getSingleProductController(req: Request, res: Response) {
  const product = await productService.getSingleProductService(productId(req));
  if (!product) throw new AppError("Product not found", 404);
  res.json({ success: true, message: "Product fetched successfully", data: product });
}

export async function createProductController(req: Request, res: Response) {
  const product = await productService.createProduct(req.body);
  res.status(201).json({ success: true, message: "Product created successfully", data: product });
}

export async function patchProductController(req: Request, res: Response) {
  const product = await productService.patchProductService(productId(req), req.body);
  if (!product) throw new AppError("Product not found", 404);
  res.json({ success: true, message: "Product updated successfully", data: product });
}

export async function DeleteProductController(req: Request, res: Response) {
  const id = productId(req);
  try {
    if (!await productService.delSingleProductService(id)) throw new AppError("Product not found", 404);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23503") {
      throw new AppError("Product is referenced by an order", 409);
    }
    throw error;
  }
  res.status(204).end();
}

export async function searchProductsController(req: Request, res: Response) {
  const { minPrice, maxPrice } = req.query;
  if (typeof minPrice !== "string" || typeof maxPrice !== "string" || !validRange(minPrice, maxPrice)) {
    throw new AppError("Valid price range is required", 400);
  }
  const products = await productService.searchProductService(minPrice, maxPrice);
  res.json({ success: true, data: products });
}
