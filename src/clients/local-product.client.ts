import { ProductReader } from "../orders/types/product-reader";
import { getSingleProductRepo } from "../product/repositories/product.repository";


export const localProductClient: ProductReader = {

    async getProduct(productId: string | null) {

        const product = await getSingleProductRepo(productId);

        if (!product) {
            return null;
        }

        return {
            id: String(product.id),
            name: product.name,
            price: String(product.price),
            stock: product.stock
        };
    }
};