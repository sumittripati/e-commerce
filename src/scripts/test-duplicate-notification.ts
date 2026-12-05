import { randomUUID } from "node:crypto";
import { connectRabbitMQ, publishConfirmed } from "../config/rabbitmq";
import { setupNotificationQueues, MAIN_QUEUE } from "../messaging/notification-queues";
import type { OrderCreatedNotification } from "../messaging/notification.types";

async function main() {
  const connection = await connectRabbitMQ();
  connection.on("error", (error) => {
    console.error(error);
    process.exitCode = 1;
  });

  try {
    const channel = await connection.createConfirmChannel();
    channel.on("error", (error) => {
      console.error(error);
      process.exitCode = 1;
    });
    await setupNotificationQueues(channel);

    const event: OrderCreatedNotification = {
      eventId: randomUUID(),
      eventType: "ORDER_CREATED",
      occurredAt: new Date().toISOString(),
      data: { orderId: "101", userId: "10", totalAmount: "75000.00" },
    };

    const content = Buffer.from(JSON.stringify(event));
    await publishConfirmed(channel, MAIN_QUEUE, content);
    await publishConfirmed(channel, MAIN_QUEUE, content);
    console.log(`Published duplicate event ${event.eventId}`);
  } finally {
    await connection.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
