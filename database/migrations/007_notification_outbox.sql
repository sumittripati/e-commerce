CREATE TABLE IF NOT EXISTS notification_outbox (
    event_id UUID PRIMARY KEY,
    payload JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notification_outbox_created
    ON notification_outbox (created_at, event_id);
