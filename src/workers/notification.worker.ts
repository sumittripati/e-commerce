import amqp from "amqplib";

import type {
  OrderCreatedNotification,
} from "../messaging/notification.types";

import {
  claimJob,
  completeJob,
  failJob,
  findJob,
} from "../messaging/notification-job.repository";

import {
  setupNotificationQueues,
  MAIN_QUEUE,
} from "../messaging/notification-queues";

import {
  publishRetry,
  publishDeadLetter,
} from "../messaging/notification-retry.publisher";

const MAX_ATTEMPTS = 3;

async function sendNotification(
  event: OrderCreatedNotification
): Promise<void> {

  if (process.env.SIMULATE_NOTIFICATION_FAILURE === "true") {
    throw new Error(
      "Simulated notification provider failure"
    );
  }

  console.log(
    `Notification sent for order ${event.data.orderId}`
  );
}

async function startWorker() {
  const connection = await amqp.connect(
    process.env.RABBITMQ_URL ??
    "amqp://guest:guest@127.0.0.1:5672"
  );

  const channel =
    await connection.createConfirmChannel();

  await setupNotificationQueues(channel);

  await channel.prefetch(1);

  console.log("Notification worker started");

  await channel.consume(
    MAIN_QUEUE,
    async (message) => {
      if (!message) return;

      let event: OrderCreatedNotification;

      try {
        event = JSON.parse(
          message.content.toString()
        ) as OrderCreatedNotification;
      } catch {
        console.error("Invalid JSON message");
        channel.nack(message, false, false);
        return;
      }

      const attempt =
        Number(message.properties.headers?.["x-attempt"] ?? 1);

      try {
        const existing = await findJob(event.eventId);

        if (existing?.status === "COMPLETED") {
          console.log(
            `Duplicate event skipped: ${event.eventId}`
          );

          channel.ack(message);
          return;
        }

        const claimed = await claimJob(
          event.eventId,
          event.data.orderId
        );

        if (!claimed) {
          console.log(
            `Event already being processed: ${event.eventId}`
          );

          channel.nack(message, false, true);
          return;
        }

        await sendNotification(event);

        await completeJob(event.eventId);

        channel.ack(message);
      } catch (error) {
        const reason =
          error instanceof Error
            ? error.message
            : "Unknown error";

        console.error(
          `Attempt ${attempt} failed:`,
          reason
        );

        try {
          await failJob(event.eventId, reason);

          if (attempt < MAX_ATTEMPTS) {
            await publishRetry(
              channel,
              event,
              attempt + 1
            );

            console.log("Moved to retry queue");
          } else {
            await publishDeadLetter(
              channel,
              event,
              attempt,
              reason
            );

            console.log("Moved to dead queue");
          }

          channel.ack(message);
        } catch (retryError) {
          console.error(
            "Retry/dead-letter publish failed:",
            retryError
          );

          channel.nack(message, false, true);
        }
      }
    },
    {
      noAck: false,
    }
  );
}

startWorker().catch(console.error);