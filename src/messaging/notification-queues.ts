import type { Channel } from "amqplib";

export const MAIN_QUEUE =
    "shopflow.order.notifications";

export const RETRY_QUEUE =
    "shopflow.order.notifications.retry";

export const DEAD_QUEUE =
    "shopflow.order.notifications.dead";


export async function setupNotificationQueues(
    channel: Channel
): Promise<void> {

    // Main Queue
    await channel.assertQueue(MAIN_QUEUE, {
        durable: true
    });


    // Dead Letter Queue
    await channel.assertQueue(DEAD_QUEUE, {
        durable: true
    });


    // Retry Queue
    await channel.assertQueue(RETRY_QUEUE, {

        durable: true,

        arguments: {

            "x-message-ttl": 5000,

            "x-dead-letter-exchange": "",

            "x-dead-letter-routing-key": MAIN_QUEUE
        }
    });
}