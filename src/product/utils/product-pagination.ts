export type ProductSort = "newest" | "oldest";

export interface ProductCursor {
  createdAt: string;
  id: number;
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
    typeof cursor.id === "string" &&
    /^[1-9]\d*$/.test(cursor.id) &&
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
  if (value.length > 2048) {
    throw new Error("Cursor too long");
  }

  const parsed: unknown = JSON.parse(
    Buffer.from(
      value,
      "base64url"
    ).toString("utf8")
  );

  if (!isValidCursor(parsed)) {
    throw new Error("Invalid cursor");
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
    throw new Error("Invalid limit");
  }

  const limit = Number(value);

  if (
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    throw new Error(
      "Limit must be between 1 and 100"
    );
  }

  return limit;
}

