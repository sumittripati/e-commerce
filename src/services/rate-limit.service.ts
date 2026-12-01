import { redisClient } from "../config/redis";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const FIXED_WINDOW_SCRIPT = `
  local key = KEYS[1]
  local limit = tonumber(ARGV[1])
  local windowMs = tonumber(ARGV[2])

  local current = redis.call("INCR", key)

  if current == 1 then
    redis.call("PEXPIRE", key, windowMs)
  end

  local ttl = redis.call("PTTL", key)

  return { current, ttl }
`;

export async function checkFixedWindowLimit(
  clientId: string,
  maxRequests: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const windowMs = windowSeconds * 1000;

  const windowId = Math.floor(
    Date.now() / windowMs
  );

  const key =
    `shopflow:ratelimit:fixed:${clientId}:${windowId}`;

  const result = await redisClient.eval(
    FIXED_WINDOW_SCRIPT,
    {
      keys: [key],
      arguments: [
        String(maxRequests),
        String(windowMs),
      ],
    }
  ) as number[];

  const count = Number(result[0]);

  const remaining = Math.max(
    0,
    maxRequests - count
  );

  const retryAfterSeconds = Math.max(
    1,
    Math.ceil(Number(result[1]) / 1000)
  );

  return {
    allowed: count <= maxRequests,
    remaining,
    retryAfterSeconds,
  };
}