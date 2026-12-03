import { promises } from "node:dns";
import pool from "../../config/db";
import { CreateProductInput, Product, UpdateProductInput } from "../types/product.types";
import { redisClient } from "../../config/redis";
import { cacheProduct, getCachedProduct, invalidateProductCache } from "./product-cacheSrvice.repository";

export async function createProduct(data: CreateProductInput) {

    const result = await pool.query(
        `INSERT INTO products (name, price, stock)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [data.name, data.price, data.stock]
    );

    return result.rows[0];
}

export async function getProductRepo(): Promise<Product[]> {
    const result = await pool.query<Product>(
        `SELECT * FROM products`
    );
    return result.rows
}

// export async function getSingleProductRepo(id: string | null): Promise<Product | null> {

//     const cacheKey = `shopflow:product:${id}`;

//     // Step 1: Check Redis
//     const cachedProduct = await redisClient.get(cacheKey);
//     if (cachedProduct !== null) {
//         console.log("Cache HIT");

//         return JSON.parse(cachedProduct);
//     }

//     // Step 3: Cache MISS
//     console.log("Cache MISS");

//     const result = await pool.query<Product>(
//         `SELECT * FROM products WHERE id = $1`,
//         [id]
//     );

//     const product = result.rows[0]
    
//     if (!product) {
//         return null;
//     }

//     // Step 4: Store product in Redis
//     await redisClient.set(
//         cacheKey,
//         JSON.stringify(product),
//         { EX: 60 }
//     );

//     // Step 5: Return product
//     return product;
// }


// export async function getSingleProductRepo(
//   id: string | null
// ): Promise<Product | null> {

//   // Step 1: Redis lookup
//   const cachedProduct = await getCachedProduct(id);

//   // Step 2: Cache HIT
//   if (cachedProduct !== null) {
//     return cachedProduct;
//   }

//   // Step 3: PostgreSQL fallback
//   const result = await pool.query<Product>(
//     `SELECT id, name, price, stock, created_at
//      FROM products
//      WHERE id = $1`,
//     [id]
//   );

//   // Step 4: Check product existence
//   const product = result.rows[0];

//   if (!product) {
//     return null;
//   }

//   // Step 5: Populate Redis cache
//   await cacheProduct(id, product);

//   // Step 6: Return product
//   return product;
// }

export async function getSingleProductRepo(
    id: string | null
): Promise<Product | null> {

    if (!id) {
        return null;
    }

    const cachedProduct = await getCachedProduct(id);

    if (cachedProduct !== null) {
        return cachedProduct;
    }

    const result = await pool.query<Product>(
        `SELECT id, name, price, stock, created_at
         FROM products
         WHERE id = $1`,
        [id]
    );

    const product = result.rows[0];

    if (!product) {
        return null;
    }
    console.log("product from docker api in repo", product)
    await cacheProduct(id, product);

    return product;
}

export async function deleteSingleProductRepo(id: string | null): Promise<number | null> {
    const result = await pool.query<Product>(
        `DELETE FROM products WHERE id = $1 RETURNING id`,
        [id]
    );
    console.log("del res", result.rowCount)
    try {
    if (redisClient.isReady) {
        await redisClient.del(
            `shopflow:product:${id}`
        );
    }
    } catch (error) {
    console.log("Cache invalidation failed");
    }
    return result.rowCount;
}

// export async function patchProductRepo(id: string | null, data: UpdateProductInput): Promise<Product | undefined> {
//     const result = await pool.query<Product>(
//       `UPDATE products
//        SET
//          name = COALESCE($1, name),
//          price = COALESCE($2, price),
//          stock = COALESCE($3, stock)
//        WHERE id = $4
//        RETURNING id, name, price, stock, created_at`,
//       [data.name, data.price, data.stock, id]
//     );
//     // await redisClient.del(`shopflow:product:${id}`);
//     try {
//     if (redisClient.isReady) {
//         await redisClient.del(
//             `shopflow:product:${id}`
//         );
//     }
//     } catch (error) {
//     console.log("Cache invalidation failed");
//     }
//     return result.rows[0];
// }

export async function patchProductRepo(id: string | null, data: UpdateProductInput): Promise<Product | undefined> {
    const result = await pool.query<Product>(
      `UPDATE products
       SET
         name = COALESCE($1, name),
         price = COALESCE($2, price),
         stock = COALESCE($3, stock)
       WHERE id = $4
       RETURNING id, name, price, stock, created_at`,
      [data.name, data.price, data.stock, id]
    );
    const invalidated = await invalidateProductCache(id);
    if (!invalidated) {
        console.warn(`Cache invalidation unconfirmed for product ${id}`);
    }
    return result.rows[0];
}

export async function putProductRepo(id: string | null, data: CreateProductInput): Promise<Product | undefined> {

    const result = await pool.query<Product>(
        `UPDATE products
         SET name = $1, 
         price = $2, 
         stock = $3
         WHERE id = $4
         RETURNING *`,

        [data.name, data.price, data.stock, id]
    );
    // await redisClient.del(`shopflow:product:${id}`);
    try {
    if (redisClient.isReady) {
        await redisClient.del(
            `shopflow:product:${id}`
        );
    }
    } catch (error) {
    console.log("Cache invalidation failed");
    }
    return result.rows[0];
}

export async function searchProductsRepo(
    minPrice: string,
    maxPrice: string
): Promise<Product[]> {

    const result = await pool.query<Product>(
        `SELECT id, name, price, stock, created_at
         FROM products
         WHERE price BETWEEN $1 AND $2
         ORDER BY price ASC, id ASC
         LIMIT 50`,
        [minPrice, maxPrice]
    );

    return result.rows;
}