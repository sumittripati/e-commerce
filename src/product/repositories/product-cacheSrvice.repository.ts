import { randomUUID } from "node:crypto";
import { redisClient } from "../../config/redis";
import type { Product } from "../types/product.types";

const PRODUCT_CACHE_TTL = 60;
const SET_IF_CURRENT = `
  local version = redis.call("GET", KEYS[2]) or ""
  if version == ARGV[1] then
    redis.call("SET", KEYS[1], ARGV[2], "EX", ARGV[3])
  end
`;

function productCacheKey(productId: string): string {
  return `shopflow:product:${productId}`;
}

function cacheReady(): boolean {
  return process.env.REDIS_ENABLED !== "false" && redisClient.isReady;
}

export async function getCachedProduct(productId: string): Promise<Product | null> {
  if (!cacheReady()) return null;

  try {
    const cached = await redisClient.get(productCacheKey(productId));
    return cached === null ? null : JSON.parse(cached) as Product;
  } catch (error) {
    console.error("Redis cache read failed:", error);
    return null;
  }
}

export async function getProductCacheVersion(productId: string): Promise<string | undefined> {
  if (!cacheReady()) return undefined;
  try {
    return await redisClient.get(`${productCacheKey(productId)}:version`) ?? "";
  } catch (error) {
    console.error("Redis cache version read failed:", error);
    return undefined;
  }
}

export async function cacheProduct(productId: string, product: Product, version: string): Promise<void> {
  if (!cacheReady()) return;
  const key = productCacheKey(productId);

  try {
    await redisClient.eval(SET_IF_CURRENT, {
      keys: [key, `${key}:version`],
      arguments: [version, JSON.stringify(product), String(PRODUCT_CACHE_TTL)],
    });
  } catch (error) {
    console.error("Redis cache write failed:", error);
  }
}

export async function invalidateProductCache(productId: string | null): Promise<void> {
  if (!productId || !cacheReady()) return;
  const key = productCacheKey(productId);

  try {
    await redisClient.multi()
      .set(`${key}:version`, randomUUID(), { EX: PRODUCT_CACHE_TTL * 2 })
      .del(key)
      .exec();
  } catch (error) {
    console.error("Product cache invalidation failed:", error);
  }
}
