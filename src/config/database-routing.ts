import { Pool } from "pg";
import { pool as primaryPool } from "./db";

export const replicaPool = process.env.DB_REPLICA_HOST
  ? new Pool({
      host: process.env.DB_REPLICA_HOST,
      port: Number(process.env.DB_REPLICA_PORT ?? 5432),
      user: process.env.DB_REPLICA_USER,
      password: process.env.DB_REPLICA_PASSWORD,
      database: process.env.DB_NAME,
      max: Number(process.env.DB_REPLICA_POOL_MAX ?? 5),
      connectionTimeoutMillis: 5000,
    })
  : null;

export function getReadPool(): Pool {
  return replicaPool ?? primaryPool;
}

export function getWritePool(): Pool {
  return primaryPool;
}