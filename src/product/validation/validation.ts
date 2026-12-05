import type { RequestHandler } from "express";

export function parseId(value: unknown): string | null {
  if (typeof value !== "string" || !/^[1-9]\d{0,18}$/.test(value) ||
      BigInt(value) > 9223372036854775807n) {
    return null;
  }
  return value;
}

function validName(value: unknown): boolean {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 150;
}

export function isValidPrice(value: unknown): boolean {
  return typeof value === "number" && /^\d{1,10}(\.\d{1,2})?$/.test(String(value));
}

export function isValidStock(value: unknown): boolean {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 2147483647;
}

function validateProduct(partial: boolean): RequestHandler {
  return (req, res, next) => {
    const data: unknown = req.body;
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return res.status(400).json({ success: false, message: "Invalid product body" });
    }

    const fields = Object.keys(data);
    if (!fields.length || fields.some((field) => !["name", "price", "stock"].includes(field))) {
      return res.status(400).json({ success: false, message: "Invalid product fields" });
    }

    const { name, price, stock } = data as Record<string, unknown>;
    if ((!partial || name !== undefined) && !validName(name)) {
      return res.status(400).json({ success: false, message: "A product name of up to 150 characters is required" });
    }
    if ((!partial || price !== undefined) && !isValidPrice(price)) {
      return res.status(400).json({ success: false, message: "Price must fit a non-negative amount with up to two decimals" });
    }
    if ((!partial || stock !== undefined) && !isValidStock(stock)) {
      return res.status(400).json({ success: false, message: "Stock must be a non-negative 32-bit integer" });
    }
    next();
  };
}

export const validateCreateProduct = validateProduct(false);
export const validatePatchProduct = validateProduct(true);
