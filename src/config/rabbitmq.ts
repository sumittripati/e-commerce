import amqp from "amqplib";

import type {
    ChannelModel,
    ConfirmChannel
} from "amqplib";

export const NOTIFICATION_QUEUE =
    "shopflow.order.notifications";

let connection: ChannelModel | null = null;

let publisherChannel: ConfirmChannel | null = null;

export async function getPublisherChannel():
    Promise<ConfirmChannel> {

    if (publisherChannel) {
        return publisherChannel;
    }

    connection = await amqp.connect(
        process.env.RABBITMQ_URL ??
        "amqp://guest:guest@127.0.0.1:5672"
    );

    publisherChannel =
        await connection.createConfirmChannel();

    await publisherChannel.assertQueue(
        NOTIFICATION_QUEUE,
        {
            durable: true
        }
    );

    return publisherChannel;
}

export async function closeRabbitMQ(): Promise<void> {

    if (publisherChannel) {
        await publisherChannel.close();
        publisherChannel = null;
    }

    if (connection) {
        await connection.close();
        connection = null;
    }
}