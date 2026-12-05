import { DependencyTimeoutError, DependencyUnavailableError } from "../../resilience/errors";
import type { ProductSnapshot } from "../types/product-reader";

export class HttpProductReader {
  private readonly baseUrl =
    process.env.PRODUCT_SERVICE_URL || process.env.PRODUCT_API_BASE_URL || "http://127.0.0.1:6001";
  private readonly timeoutMs = Number(process.env.PRODUCT_API_TIMEOUT_MS || 1500);

  async getById(productId: string, signal?: AbortSignal): Promise<ProductSnapshot | null> {
    const timeout = AbortSignal.timeout(this.timeoutMs);
    const requestSignal = signal ? AbortSignal.any([timeout, signal]) : timeout;

    try {
      const url = new URL(`/internal/products/${encodeURIComponent(productId)}`, this.baseUrl);
      const response = await fetch(url, { signal: requestSignal });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`Unexpected product response ${response.status}`);

      const product = (await response.json()) as ProductSnapshot;
      if (!product || product.id !== productId || typeof product.name !== "string" ||
          typeof product.price !== "string" || !/^\d+(\.\d{1,2})?$/.test(product.price) ||
          !Number.isSafeInteger(product.stock) || product.stock < 0) {
        throw new Error("Invalid product response");
      }

      return product;
    } catch {
      if (requestSignal.aborted) throw new DependencyTimeoutError("Product Service");
      throw new DependencyUnavailableError("Product Service");
    }
  }
}
