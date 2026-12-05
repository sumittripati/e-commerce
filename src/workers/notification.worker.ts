import "dotenv/config";
import { setTimeout as pause } from "node:timers/promises";
import type { ConfirmChannel, ConsumeMessage } from "amqplib";
import pool from "../config/db";
import { connectRabbitMQ, publishConfirmed } from "../config/rabbitmq";
import { claimJob, finishJob, jobCompleted } from "../messaging/notification-job.repository";
import { setupNotificationQueues, MAIN_QUEUE, RETRY_QUEUE, DEAD_QUEUE } from "../messaging/notification-queues";
import type { OrderCreatedNotification } from "../messaging/notification.types";
import { parseId } from "../product/validation/validation";

const MAX_ATTEMPTS = 3;
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
let stopping = false;

function readEvent(message: ConsumeMessage): OrderCreatedNotification {
  const event = JSON.parse(message.content.toString()) as OrderCreatedNotification;
  if (!event || typeof event.eventId !== "string" || !UUID.test(event.eventId) ||
      event.eventType !== "ORDER_CREATED" || !parseId(event.data?.orderId) ||
      !parseId(event.data?.userId) || typeof event.data?.totalAmount !== "string") {
    throw new Error("Invalid notification payload");
  }
  return event;
}

async function processMessage(channel: ConfirmChannel, message: ConsumeMessage) {
  let event: OrderCreatedNotification;
  try {
    event = readEvent(message);
  } catch {
    await publishConfirmed(channel, DEAD_QUEUE, message.content, { "x-failure-reason": "Invalid notification payload" });
    channel.ack(message);
    return;
  }

  const attempt = message.properties.headers?.["x-attempt"];
  const currentAttempt = typeof attempt === "number" && Number.isSafeInteger(attempt) && attempt > 0 ? attempt : 1;
  const lease = await claimJob(event.eventId, event.data.orderId);
  if (lease === null) {
    if (!await jobCompleted(event.eventId)) {
      await publishConfirmed(channel, RETRY_QUEUE, message.content, { "x-attempt": currentAttempt });
    }
    channel.ack(message);
    return;
  }

  if (process.env.SIMULATE_NOTIFICATION_FAILURE === "true") {
    const failure = "Simulated notification provider failure";
    await finishJob(event.eventId, lease, failure);
    const retry = currentAttempt < MAX_ATTEMPTS;
    await publishConfirmed(channel, retry ? RETRY_QUEUE : DEAD_QUEUE, message.content, {
      "x-attempt": retry ? currentAttempt + 1 : currentAttempt,
      "x-failure-reason": failure,
    });
  } else {
    console.log(`Processed simulated notification for order ${event.data.orderId}`);
    await finishJob(event.eventId, lease, null);
  }

  channel.ack(message);
}

async function flushOutbox(channel: ConfirmChannel): Promise<boolean> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query<{ event_id: string; payload: OrderCreatedNotification }>(
      `SELECT event_id, payload FROM notification_outbox
       ORDER BY created_at, event_id LIMIT 1 FOR UPDATE SKIP LOCKED`
    );
    const event = result.rows[0];
    if (event) {
      await publishConfirmed(channel, MAIN_QUEUE, Buffer.from(JSON.stringify(event.payload)), { "x-attempt": 1 });
      await client.query("DELETE FROM notification_outbox WHERE event_id = $1", [event.event_id]);
    }
    await client.query("COMMIT");
    return Boolean(event);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function startWorker() {
  const connection = await connectRabbitMQ();
  let failed = false;
  function stop(error?: unknown) {
    if (error && !stopping) {
      console.error("Notification worker failed:", error);
      failed = true;
    }
    stopping = true;
  }

  connection.on("error", stop);
  connection.on("close", () => stop(new Error("RabbitMQ connection closed")));
  process.once("SIGINT", () => stop());
  process.once("SIGTERM", () => stop());

  let inFlight: Promise<void> | undefined;
  try {
    const publisher = await connection.createConfirmChannel();
    const consumer = await connection.createConfirmChannel();

    for (const channel of [publisher, consumer]) {
      channel.on("error", stop);
      channel.on("close", () => stop(new Error("RabbitMQ channel closed")));
    }

    await setupNotificationQueues(publisher);
    await consumer.prefetch(1);
    const subscription = await consumer.consume(MAIN_QUEUE, (message) => {
      if (!message) {
        stop(new Error("RabbitMQ canceled the consumer"));
        return;
      }
      inFlight = processMessage(consumer, message).catch(stop);
    });

    console.log("Notification worker started");
    while (!stopping) {
      if (!await flushOutbox(publisher)) await pause(500);
    }

    if (!failed) {
      await consumer.cancel(subscription.consumerTag);
      await inFlight;
    }
    if (failed) process.exitCode = 1;
  } finally {
    stopping = true;
    await connection.close().catch(() => {});
    await inFlight;
  }
}

startWorker()
  .catch((error) => {
    console.error("Notification worker stopped with an error:", error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
