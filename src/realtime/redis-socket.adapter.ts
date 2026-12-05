import {
  createAdapter,
} from "@socket.io/redis-adapter";

import {
  createClient,
  type RedisClientType,
} from "redis";

import type {
  ShopFlowIO,
} from "./socket.server";

let publisher: RedisClientType | null = null;
let subscriber: RedisClientType | null = null;

export async function setupRedisSocketAdapter(
  io: ShopFlowIO
): Promise<void> {
  const redisUrl =
    process.env.REDIS_URL ??
    "redis://127.0.0.1:6379";

  const pubClient = createClient({
    url: redisUrl,
  });

  const subClient = pubClient.duplicate();

  pubClient.on("error", (error) => {
    console.error(
      "Socket Redis publisher error:",
      error
    );
  });

  subClient.on("error", (error) => {
    console.error(
      "Socket Redis subscriber error:",
      error
    );
  });

  try {
    await Promise.all([
      pubClient.connect(),
      subClient.connect(),
    ]);
  } catch (error) {
    await Promise.allSettled([
      pubClient.quit(),
      subClient.quit(),
    ]);

    throw error;
  }

  io.adapter(
    createAdapter(pubClient, subClient)
  );

  publisher = pubClient;
  subscriber = subClient;

  console.log(
    "Socket.IO Redis adapter connected"
  );
}

export async function closeRedisSocketAdapter():
  Promise<void> {
  await Promise.allSettled([
    publisher?.quit(),
    subscriber?.quit(),
  ]);

  publisher = null;
  subscriber = null;
}