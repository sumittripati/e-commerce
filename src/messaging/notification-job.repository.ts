import pool from "../config/db";

export async function claimJob(eventId: string, orderId: string): Promise<number | null> {
  const result = await pool.query<{ attempts: number }>(
    `INSERT INTO notification_jobs (event_id, order_id, status, attempts, lease_until)
     VALUES ($1, $2, 'PROCESSING', 1, NOW() + INTERVAL '60 seconds')
     ON CONFLICT (event_id) DO UPDATE SET
       status = 'PROCESSING',
       attempts = notification_jobs.attempts + 1,
       lease_until = NOW() + INTERVAL '60 seconds'
     WHERE notification_jobs.status IN ('PENDING', 'FAILED')
       OR (notification_jobs.status = 'PROCESSING' AND
           (notification_jobs.lease_until IS NULL OR notification_jobs.lease_until <= NOW()))
     RETURNING attempts`,
    [eventId, orderId]
  );
  return result.rows[0]?.attempts ?? null;
}

export async function jobCompleted(eventId: string): Promise<boolean> {
  const result = await pool.query(
    "SELECT 1 FROM notification_jobs WHERE event_id = $1 AND status = 'COMPLETED'",
    [eventId]
  );
  return result.rowCount === 1;
}

export async function finishJob(
  eventId: string,
  lease: number,
  failure: string | null
): Promise<void> {
  const result = await pool.query(
    `UPDATE notification_jobs
     SET status = $3, lease_until = NULL, last_error = $4::text,
         processed_at = CASE WHEN $4::text IS NULL THEN NOW() END
     WHERE event_id = $1 AND attempts = $2 AND status = 'PROCESSING'`,
    [eventId, lease, failure === null ? "COMPLETED" : "FAILED", failure]
  );
  if (!result.rowCount) throw new Error("Notification job lease was lost");
}
