export type ProductSort = "newest" | "oldest";

export interface ProductCursor {
  createdAt: string;
  id: string;
  sort: ProductSort;
  minPrice: string | null;
  maxPrice: string | null;
  search: string | null;
}

export interface ProductListQuery {
  limit: number;
  sort: ProductSort;
  minPrice: string | null;
  maxPrice: string | null;
  search: string | null;
  cursor: ProductCursor | null;
}

export function encodeCursor(
  cursor: ProductCursor
): string {
  return Buffer.from(
    JSON.stringify(cursor),
    "utf8"
  ).toString("base64url");
}

export function isValidCursor(
  value: unknown
): value is ProductCursor {
  if (
    typeof value !== "object" ||
    value === null
  ) {
    return false;
  }

  const cursor = value as Record<
    string,
    unknown
  >;

  return (
    typeof cursor.createdAt === "string" &&
    !Number.isNaN(
      Date.parse(cursor.createdAt)
    ) &&
    parseId(cursor.id) !== null &&
    (
      cursor.sort === "newest" ||
      cursor.sort === "oldest"
    ) &&
    (
      cursor.minPrice === null ||
      typeof cursor.minPrice === "string"
    ) &&
    (
      cursor.maxPrice === null ||
      typeof cursor.maxPrice === "string"
    ) &&
    (
      cursor.search === null ||
      typeof cursor.search === "string"
    )
  );
}

export function decodeCursor(
  value: string
): ProductCursor {
  if (value.length > 2048 || !/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new AppError("Invalid cursor", 400);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
  } catch {
    throw new AppError("Invalid cursor", 400);
  }

  if (!isValidCursor(parsed)) {
    throw new AppError("Invalid cursor", 400);
  }

  return parsed;
}

export function parsePositiveLimit(
  value: unknown
): number {
  if (value === undefined) {
    return 10;
  }

  if (
    typeof value !== "string" ||
    !/^\d+$/.test(value)
  ) {
    throw new AppError("Invalid limit", 400);
  }

  const limit = Number(value);

  if (
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    throw new AppError("Limit must be between 1 and 100", 400);
  }

  return limit;
}

import { AppError } from "../../utils/AppError";
import { parseId } from "../validation/validation";

