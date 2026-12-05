export interface Product {
 id: string,
 name: string,
 price: string,
 stock: number
 created_at: Date;
}
export type CreateProductInput = Pick<Product, "name" | "stock"> & { price: number }
export type UpdateProductInput = Partial<CreateProductInput>
