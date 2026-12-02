import { ProductReader, ProductSnapshot } from "../orders/types/product-reader";


export const httpProductClient: ProductReader = {

    async getProduct(productId: string) {

        try {

            const baseUrl =
                process.env.PRODUCT_SERVICE_URL ??
                "http://127.0.0.1:6001";
            
            console.log("Product API URL:", baseUrl);
            const response = await fetch(
                `${baseUrl}/internal/products/${encodeURIComponent(productId)}`,
                {
                    signal: AbortSignal.timeout(1500)
                }
            );
            console.log("Product API URL:", response);

            if (response.status === 404) {
                return null;
            }

            if (!response.ok) {
                throw new Error("Invalid HTTP response");
            }

            const product = await response.json() as ProductSnapshot;

            if (
                !product ||
                typeof product.id !== "string" ||
                typeof product.name !== "string" ||
                typeof product.price !== "string" ||
                !/^\d+(\.\d{1,2})?$/.test(product.price) ||
                !Number.isSafeInteger(product.stock) ||
                product.stock < 0
            ) {
                throw new Error("Invalid product response");
            }

            return product;

        } catch(error) {
            console.error("HTTP Product Client Error:", error);
            throw new Error("Product service unavailable");
        }
    }
};