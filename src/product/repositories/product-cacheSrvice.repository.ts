import { redisClient } from "../../config/redis";
import type { Product } from "../types/product.types";

const PRODUCT_CACHE_TTL = 60;

function productCacheKey(productId: string | null): string {
  return `shopflow:product:${productId}`;
}

export async function getCachedProduct(
  productId: string | null
): Promise<Product | null> {
  if (
    process.env.REDIS_ENABLED === "false" ||
    !redisClient.isReady
  ) {
    return null;
  }

  try {
    const cached = await redisClient.get(
      productCacheKey(productId)
    );

    if (cached === null) {
      return null;
    }

    return JSON.parse(cached) as Product;
  } catch (error) {
    console.error("Redis cache read failed:", error);
    return null;
  }
}

export async function cacheProduct(
  productId: string | null,
  product: Product
): Promise<void> {
  if (
    process.env.REDIS_ENABLED === "false" ||
    !redisClient.isReady
  ) {
    return;
  }

  try {
    await redisClient.set(
      productCacheKey(productId),
      JSON.stringify(product),
      { EX: PRODUCT_CACHE_TTL }
    );
  } catch (error) {
    console.error("Redis cache write failed:", error);
  }
}

export async function invalidateProductCache(
  productId: string | null
): Promise<boolean> {
  if (
    process.env.REDIS_ENABLED === "false" ||
    !redisClient.isReady
  ) {
    return false;
  }

  try {
    await redisClient.del(
      `shopflow:product:${productId}`
    );

    return true;
  } catch (error) {
    console.error(
      "Product cache invalidation failed:",
      error
    );

    return false;
  }
}