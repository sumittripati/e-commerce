import "dotenv/config";

import { randomUUID } from "node:crypto";

import {
    getPublisherChannel,
    NOTIFICATION_QUEUE,
    closeRabbitMQ
} from "../config/rabbitmq";

import type {
    OrderCreatedNotification
} from "../messaging/notification.types";


async function main() {

    const event: OrderCreatedNotification = {

        eventId: randomUUID(),

        eventType: "ORDER_CREATED",

        occurredAt: new Date().toISOString(),

        data: {
            orderId: "101",
            userId: "10",
            totalAmount: "75000.00"
        }
    };


    const channel = await getPublisherChannel();


    const payload = Buffer.from(
        JSON.stringify(event)
    );


    // First message

    channel.sendToQueue(
        NOTIFICATION_QUEUE,
        payload,
        {
            persistent: true
        }
    );


    // Duplicate message with same eventId

    channel.sendToQueue(
        NOTIFICATION_QUEUE,
        payload,
        {
            persistent: true
        }
    );


    await channel.waitForConfirms();


    console.log(
        `Published duplicate event ${event.eventId}`
    );
}


main()
    .catch(console.error)
    .finally(closeRabbitMQ);