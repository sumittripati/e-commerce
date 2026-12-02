
import { toPaise, fromPaise } from "../../utils/money";
import { ProductReader } from "../types/product-reader";

interface OrderPreviewInput {
    productId: string;
    quantity: number;
}

export async function previewOrderService(
    input: OrderPreviewInput,
    productReader: ProductReader
) {

    const product = await productReader.getProduct(
        input.productId
    );

    if (!product) {
        return {
            status: "PRODUCT_NOT_FOUND"
        };
    }

    if (product.stock < input.quantity) {
        return {
            status: "INSUFFICIENT_STOCK",
            availableStock: product.stock
        };
    }

    const total =
        toPaise(product.price) * BigInt(input.quantity);

    return {
        status: "AVAILABLE",
        productId: product.id,
        productName: product.name,
        quantity: input.quantity,
        unitPrice: product.price,
        estimatedTotal: fromPaise(total)
    };
}