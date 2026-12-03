import bcrypt from "bcrypt";


import {
  signAccessToken,
  type UserRole,
} from "../../config/jwt";
import pool from "../../config/db";

interface UserRow {
  id: string;
  email: string;
  password_hash: string | null;
  role: UserRole;
}

export async function loginUser(
  email: string,
  password: string
): Promise<string | null> {
  const result = await pool.query<UserRow>(
    `SELECT id, email, password_hash, role
     FROM users
     WHERE email = $1`,
    [email]
  );

  const user = result.rows[0];

  if (!user?.password_hash) {
    return null;
  }

  const validPassword = await bcrypt.compare(
    password,
    user.password_hash
  );

  if (!validPassword) {
    return null;
  }

  return signAccessToken({
    id: user.id,
    role: user.role,
  });
}