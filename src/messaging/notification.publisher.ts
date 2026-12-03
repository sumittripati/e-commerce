import { randomUUID } from "node:crypto";

import {
    getPublisherChannel,
    NOTIFICATION_QUEUE
} from "../config/rabbitmq";

import type {
    OrderCreatedNotification
} from "./notification.types";


export async function publishOrderCreatedNotification(
    data: OrderCreatedNotification["data"]
): Promise<void> {

    const event: OrderCreatedNotification = {

        eventId: randomUUID(),

        eventType: "ORDER_CREATED",

        occurredAt: new Date().toISOString(),

        data
    };

    const channel = await getPublisherChannel();

    channel.sendToQueue(
        NOTIFICATION_QUEUE,

        Buffer.from(JSON.stringify(event)),

        {
            persistent: true,

            contentType: "application/json",

            headers: {
                "x-attempt": 1
            }
        }
    );

    await channel.waitForConfirms();

    console.log(
        `Notification event published: ${event.eventId}`
    );
}