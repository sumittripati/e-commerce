import "dotenv/config";
import amqp from "amqplib";
import type { ConfirmChannel, Options } from "amqplib";
import { MAIN_QUEUE } from "../messaging/notification-queues";

export const NOTIFICATION_QUEUE = MAIN_QUEUE;

export async function connectRabbitMQ() {
  const address = process.env.RABBITMQ_URL || {
    hostname: process.env.RABBITMQ_HOST || "127.0.0.1",
    username: process.env.RABBITMQ_USER || "guest",
    password: process.env.RABBITMQ_PASSWORD || "guest",
  };
  return amqp.connect(
    address,
    { timeout: 5000 }
  );
}

export function publishConfirmed(
  channel: ConfirmChannel,
  queue: string,
  content: Buffer,
  headers: Options.Publish["headers"] = {}
): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error(`RabbitMQ confirmation timed out for ${queue}`));
    }, 5000);

    try {
      channel.sendToQueue(queue, content, {
        persistent: true,
        contentType: "application/json",
        headers,
      }, (error) => {
        clearTimeout(timeout);
        if (error) reject(error);
        else resolve();
      });
    } catch (error) {
      clearTimeout(timeout);
      reject(error);
    }
  });
}
