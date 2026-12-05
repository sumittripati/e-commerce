import pool from "../../config/db";
import { cacheProduct, getCachedProduct, getProductCacheVersion } from "../repositories/product-cacheSrvice.repository";
import { Product } from "../types/product.types";


const inFlight = new Map<
  string,
  Promise<Product | null>
>();

async function loadFromDatabase(
  productId: string
): Promise<Product | null> {
  const result = await pool.query<Product>(
    `SELECT id, name, price, stock, created_at
     FROM products
     WHERE id = $1`,
    [productId]
  );

  return result.rows[0] ?? null;
}

export async function getProductWithCache(
  productId: string
): Promise<{
  product: Product | null;
  source: "redis" | "postgresql";
}> {
  const cached = await getCachedProduct(productId);

  if (cached !== null) {
    return {
      product: cached,
      source: "redis",
    };
  }

  const existing = inFlight.get(productId);

  if (existing) {
    const product = await existing;

    return {
      product,
      source: "postgresql",
    };
  }

  const task = (async () => {
    // Recheck after another request may have populated cache.
    const secondCheck = await getCachedProduct(productId);

    if (secondCheck !== null) {
      return secondCheck;
    }

    const version = await getProductCacheVersion(productId);
    const product = await loadFromDatabase(productId);

    if (product !== null && version !== undefined) {
      await cacheProduct(productId, product, version);
    }

    return product;
  })();

  inFlight.set(productId, task);

  try {
    const product = await task;

    return {
      product,
      source: "postgresql",
    };
  } finally {
    if (inFlight.get(productId) === task) {
      inFlight.delete(productId);
    }
  }
}
