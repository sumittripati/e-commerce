
import {
  encodeCursor,
  type ProductListQuery,
} from "../utils/product-pagination";

import type { Product } from "../types/product.types";
import pool from "../../config/db";

export async function listProducts(
  query: ProductListQuery
) {
  const values: unknown[] = [];

  const conditions: string[] = [];

  if (query.minPrice !== null) {
    values.push(query.minPrice);

    conditions.push(
      `price >= $${values.length}`
    );
  }

  if (query.maxPrice !== null) {
    values.push(query.maxPrice);

    conditions.push(
      `price <= $${values.length}`
    );
  }

  if (query.search !== null) {
    values.push(`%${query.search}%`);

    conditions.push(
      `name ILIKE $${values.length}`
    );
  }

  if (query.cursor !== null) {
    values.push(query.cursor.createdAt);

    const dateParameter = `$${values.length}`;

    values.push(query.cursor.id);

    const idParameter = `$${values.length}`;

    const operator =
      query.sort === "newest" ? "<" : ">";

    conditions.push(
      `(created_at, id) ${operator}
       (${dateParameter}::timestamptz,
        ${idParameter}::bigint)`
    );
  }

  const whereClause =
    conditions.length > 0
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

  const direction =
    query.sort === "newest" ? "DESC" : "ASC";

  values.push(query.limit + 1);

  const sql = `
    SELECT id, name, price, stock, created_at,
           to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cursor_timestamp
    FROM products
    ${whereClause}
    ORDER BY created_at ${direction},
             id ${direction}
    LIMIT $${values.length}
  `;

  const result = await pool.query<Product & { cursor_timestamp: string }>(
    sql,
    values
  );

  const hasNextPage =
    result.rows.length > query.limit;

  const rows = result.rows.slice(
    0,
    query.limit
  );

  const lastProduct =
    rows[rows.length - 1];

  const nextCursor =
    hasNextPage && lastProduct
      ? encodeCursor({
          createdAt: lastProduct.cursor_timestamp,
          id: lastProduct.id,
          sort: query.sort,
          minPrice: query.minPrice,
          maxPrice: query.maxPrice,
          search: query.search,
        })
      : null;

  return {
    data: rows.map(({ cursor_timestamp: _cursorTimestamp, ...product }) => product),
    pagination: {
      limit: query.limit,
      hasNextPage,
      nextCursor,
    },
  };
}
