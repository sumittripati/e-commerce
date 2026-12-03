CREATE TABLE IF NOT EXISTS notification_jobs (
    event_id UUID PRIMARY KEY,

    order_id BIGINT NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',

    attempts INTEGER NOT NULL DEFAULT 0,

    last_error TEXT,

    processed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT notification_jobs_valid_status
        CHECK (
            status IN (
                'PENDING',
                'PROCESSING',
                'COMPLETED',
                'FAILED'
            )
        )
);

ALTER TABLE notification_jobs
ADD COLUMN IF NOT EXISTS lease_until TIMESTAMPTZ;