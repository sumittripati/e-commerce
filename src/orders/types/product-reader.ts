export interface ProductSnapshot {
    id: string;
    name: string;
    price: string;
    stock: number;
}

export interface ProductReader {
    getProduct(
        productId: string
    ): Promise<ProductSnapshot | null>;
}