import pool from "../../config/db";

export interface OrderTrackingRow {
  id: string;
  status: string;
  updatedAt: string | null;
}

export async function findOrderTracking(
  orderId: string,
  userId: string
): Promise<OrderTrackingRow | null> {
  const result = await pool.query<{
    id: string;
    status: string;
    updated_at: Date | null;
  }>(
    `
      SELECT
        id::text AS id,
        status,
        NULL::timestamptz AS updated_at
      FROM orders
      WHERE id = $1
        AND user_id = $2
    `,
    [orderId, userId]
  );

  const row = result.rows[0];

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    status: row.status,
    updatedAt: row.updated_at?.toISOString() ?? null,
  };
}