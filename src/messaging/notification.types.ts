export interface OrderCreatedNotification {
    eventId: string;

    eventType: "ORDER_CREATED";

    occurredAt: string;

    data: {
        orderId: string;
        userId: string;
        totalAmount: string;
    };
}