import type { ConfirmChannel } from "amqplib";

import {
    RETRY_QUEUE,
    DEAD_QUEUE
} from "./notification-queues";

import type {
    OrderCreatedNotification
} from "./notification.types";


// 1. Publish message to Retry Queue

export async function publishRetry(
    channel: ConfirmChannel,
    event: OrderCreatedNotification,
    attempt: number
): Promise<void> {

    channel.sendToQueue(
        RETRY_QUEUE,

        Buffer.from(JSON.stringify(event)),

        {
            persistent: true,

            contentType: "application/json",

            headers: {
                "x-attempt": attempt
            }
        }
    );

    await channel.waitForConfirms();
}


// 2. Publish message to Dead Letter Queue

export async function publishDeadLetter(
    channel: ConfirmChannel,
    event: OrderCreatedNotification,
    attempt: number,
    reason: string
): Promise<void> {

    channel.sendToQueue(
        DEAD_QUEUE,

        Buffer.from(JSON.stringify(event)),

        {
            persistent: true,

            contentType: "application/json",

            headers: {
                "x-attempt": attempt,

                "x-failure-reason": reason
            }
        }
    );

    await channel.waitForConfirms();
}