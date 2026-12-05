import type { ProductReader } from "../orders/types/product-reader";
import { HttpProductReader } from "../orders/adapters/http-product-reader";
import { ResilientProductReader } from "../resilience/resilient-product-reader";

const reader = new ResilientProductReader(new HttpProductReader());

export const httpProductClient: ProductReader = {
  async getProduct(productId) {
    return productId === null ? null : reader.getById(productId);
  },
};
