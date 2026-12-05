import { createAdapter } from "@socket.io/redis-adapter";
import { redisClient } from "../config/redis";
import type { ShopFlowIO } from "./socket.server";

let clients: ReturnType<typeof createAdapterClient>[] = [];

function createAdapterClient() {
  let connected = false;
  const client = redisClient.duplicate({
    socket: {
      connectTimeout: 5000,
      reconnectStrategy: (retries, error) =>
        connected ? Math.min(250 * 2 ** retries, 5000) : error,
    },
  });
  client.on("ready", () => { connected = true; });
  client.on("error", (error) => console.error("Socket.IO Redis error:", error.message));
  return client;
}

export async function setupRedisSocketAdapter(io: ShopFlowIO): Promise<void> {
  const publisher = createAdapterClient();
  const subscriber = createAdapterClient();
  clients = [publisher, subscriber];
  // The adapter dispatches Redis publishes without awaiting them.
  const safePublisher = {
    on: publisher.on.bind(publisher),
    off: publisher.off.bind(publisher),
    pSubscribe: publisher.pSubscribe.bind(publisher),
    publish: (...args: Parameters<typeof publisher.publish>) =>
      publisher.publish(...args).catch((error) => {
        console.error("Socket.IO broadcast failed:", error.message);
        return 0;
      }),
  };

  try {
    await Promise.all(clients.map((client) => client.connect()));
    io.adapter(createAdapter(safePublisher, subscriber));
  } catch (error) {
    closeRedisSocketAdapter();
    throw error;
  }
}

export function isRedisSocketAdapterReady(): boolean {
  return clients.length === 2 && clients.every((client) => client.isReady);
}

export function closeRedisSocketAdapter(): void {
  for (const client of clients) {
    if (client.isOpen) client.destroy();
  }
  clients = [];
}
