import { httpProductClient } from "../../clients/http-product.client";
import { AppError } from "../../utils/AppError";

export async function verifyProductDependency(productIds: string[]): Promise<void> {
  if (process.env.ORDER_REQUIRE_PRODUCT_SERVICE !== "true") return;

  for (const productId of productIds) {
    if (!await httpProductClient.getProduct(productId)) {
      throw new AppError(`Product ${productId} not found`, 404);
    }
  }
}
