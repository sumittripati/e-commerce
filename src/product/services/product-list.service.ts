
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
    SELECT id, name, price, stock, created_at
    FROM products
    ${whereClause}
    ORDER BY created_at ${direction},
             id ${direction}
    LIMIT $${values.length}
  `;

  const result = await pool.query<Product>(
    sql,
    values
  );

  const hasNextPage =
    result.rows.length > query.limit;

  const products = result.rows.slice(
    0,
    query.limit
  );

  const lastProduct =
    products[products.length - 1];

  const nextCursor =
    hasNextPage && lastProduct
      ? encodeCursor({
          createdAt:
            new Date(lastProduct.created_at)
              .toISOString(),
          id: lastProduct.id,
          sort: query.sort,
          minPrice: query.minPrice,
          maxPrice: query.maxPrice,
          search: query.search,
        })
      : null;

  return {
    data: products,
    pagination: {
      limit: query.limit,
      hasNextPage,
      nextCursor,
    },
  };
}