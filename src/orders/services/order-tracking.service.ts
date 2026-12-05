import { findOrderTracking, type OrderTrackingRow } from "../repositories/order-tracking.repository";


export class OrderTrackingService {
  async getStatus(
    orderId: string,
    userId: string
  ): Promise<OrderTrackingRow | null> {
    return findOrderTracking(orderId, userId);
  }
}

export const orderTrackingService =
  new OrderTrackingService();