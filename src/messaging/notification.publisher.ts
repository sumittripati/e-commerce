import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import type { OrderCreatedNotification } from "./notification.types";

export async function enqueueOrderCreatedNotification(
  client: PoolClient,
  data: OrderCreatedNotification["data"]
): Promise<void> {
  const event: OrderCreatedNotification = {
    eventId: randomUUID(),
    eventType: "ORDER_CREATED",
    occurredAt: new Date().toISOString(),
    data,
  };
  await client.query(
    "INSERT INTO notification_outbox (event_id, payload) VALUES ($1, $2)",
    [event.eventId, event]
  );
}
