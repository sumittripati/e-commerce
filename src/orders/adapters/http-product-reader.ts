import { DependencyTimeoutError, DependencyUnavailableError } from "../../middlewares/dependency-error.middleware";

interface ProductDTO {
  id: string;
  name: string;
  price: string;
  stock: number;
}

export class HttpProductReader {
  private readonly baseUrl =
    process.env.PRODUCT_API_BASE_URL ??
    "http://127.0.0.1:6001";

  private readonly timeoutMs =
    Number(process.env.PRODUCT_API_TIMEOUT_MS ?? 1500);

  async getById(
    productId: string
  ): Promise<ProductDTO | null> {
    const url = new URL(
      `/products/${encodeURIComponent(productId)}`,
      this.baseUrl
    );

    try {
      const response = await fetch(url, {
        method: "GET",
        signal: AbortSignal.timeout(this.timeoutMs),
      });

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        throw new DependencyUnavailableError(
          "Product Service"
        );
      }

      const product =
        (await response.json()) as ProductDTO;

      return product;
    } catch (error) {
      if (
        error instanceof DependencyUnavailableError
      ) {
        throw error;
      }

      if (
        error instanceof Error &&
        (
          error.name === "TimeoutError" ||
          error.name === "AbortError"
        )
      ) {
        throw new DependencyTimeoutError(
          "Product Service"
        );
      }

      throw new DependencyUnavailableError(
        "Product Service"
      );
    }
  }
}