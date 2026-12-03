import pool from "../config/db";

export type JobStatus =
    | "PENDING"
    | "PROCESSING"
    | "COMPLETED"
    | "FAILED";

export interface NotificationJob {
    event_id: string;
    order_id: string;
    status: JobStatus;
    attempts: number;
}


// 1. Find existing job

export async function findJob(
    eventId: string
): Promise<NotificationJob | null> {

    const result = await pool.query<NotificationJob>(
        `SELECT event_id, order_id, status, attempts
         FROM notification_jobs
         WHERE event_id = $1`,
        [eventId]
    );

    return result.rows[0] ?? null;
}


// 2. Claim job with 60-second lease

export async function claimJob(
    eventId: string,
    orderId: string
): Promise<boolean> {

    const result = await pool.query(
        `INSERT INTO notification_jobs
        (
            event_id,
            order_id,
            status,
            attempts,
            lease_until
        )
        VALUES (
            $1,
            $2,
            'PROCESSING',
            1,
            NOW() + INTERVAL '60 seconds'
        )
        ON CONFLICT (event_id)
        DO UPDATE SET
            status = 'PROCESSING',
            attempts = notification_jobs.attempts + 1,
            lease_until = NOW() + INTERVAL '60 seconds'

        WHERE notification_jobs.status != 'COMPLETED'
        AND (
            notification_jobs.status != 'PROCESSING'
            OR notification_jobs.lease_until < NOW()
        )

        RETURNING event_id`,

        [eventId, orderId]
    );

    return result.rowCount === 1;
}


// 3. Mark job as completed

export async function completeJob(
    eventId: string
): Promise<void> {

    await pool.query(
        `UPDATE notification_jobs
         SET
            status = 'COMPLETED',
            processed_at = NOW(),
            lease_until = NULL,
            last_error = NULL

         WHERE event_id = $1`,

        [eventId]
    );
}


// 4. Mark job as failed

export async function failJob(
    eventId: string,
    errorMessage: string
): Promise<void> {

    await pool.query(
        `UPDATE notification_jobs
         SET
            status = 'FAILED',
            lease_until = NULL,
            last_error = $2

         WHERE event_id = $1`,

        [eventId, errorMessage]
    );
}