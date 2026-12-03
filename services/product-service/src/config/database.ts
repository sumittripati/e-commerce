import "dotenv/config";

import { Pool } from "pg";

export const productPool = new Pool({
  host: process.env.PRODUCT_DB_HOST ??
    "localhost",

  port: Number(
    process.env.PRODUCT_DB_PORT ?? 5432
  ),

  user: process.env.PRODUCT_DB_USER ??
    "postgres",

  password:
    process.env.PRODUCT_DB_PASSWORD,

  database:
    process.env.PRODUCT_DB_NAME ??
    "shopflow_product_db",

  max: 10,
});