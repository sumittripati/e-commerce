import { HttpProductReader } from "../adapters/http-product-reader";

const productReader = new HttpProductReader();

export async function verifyProductDependency(
  productIds: string[]
): Promise<void> {
  if (
    process.env.ORDER_REQUIRE_PRODUCT_SERVICE !== "true"
  ) {
    return;
  }

  for (const productId of productIds) {
    const product =
      await productReader.getById(productId);

    if (!product) {
      const error = new Error(
        `Product ${productId} not found`
      );

      Object.assign(error, {
        statusCode: 404,
      });

      throw error;
    }
  }
}