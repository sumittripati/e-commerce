import pool from "../../config/db";
import type { User } from "../types/user.types";

export async function createUserRepo(
  name: string,
  email: string,
  passwordHash: string | null
): Promise<User> {
  const result = await pool.query<User>(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, created_at`,
    [name, email, passwordHash]
  );
  return result.rows[0];
}

export async function getUserRepo(): Promise<User[]> {
  const result = await pool.query<User>(
    "SELECT id, name, email, created_at FROM users ORDER BY id"
  );
  return result.rows;
}
