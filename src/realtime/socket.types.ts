export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export interface OrderStatusEvent {
  orderId: string;
  status: OrderStatus;
  occurredAt: string;
}

export interface SubscribeOrderPayload {
  orderId: string;
}

export interface SocketAck {
  ok: boolean;
  message?: string;
  status?: OrderStatus;
}

export interface ClientToServerEvents {
  "order:subscribe": (
    payload: SubscribeOrderPayload,
    callback: (result: SocketAck) => void
  ) => void;

  "order:unsubscribe": (
    payload: SubscribeOrderPayload,
    callback: (result: SocketAck) => void
  ) => void;
}

export interface ServerToClientEvents {
  "order:status": (
    event: OrderStatusEvent
  ) => void;
}

export interface InterServerEvents {}

export interface SocketData {
  userId: string;
}