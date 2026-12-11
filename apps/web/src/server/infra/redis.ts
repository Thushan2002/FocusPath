import "server-only";
import { Redis } from "ioredis";
import { env } from "@/config/env";
import { createLogger } from "@/server/logging";

const redisLogger = createLogger("redis");

const g = globalThis as unknown as { __fpRedis?: Redis };

export function redis(): Redis {
  if (!g.__fpRedis) {
    const client = new Redis(env().REDIS_URL, { maxRetriesPerRequest: null, lazyConnect: false });
    // Without a listener ioredis prints "Unhandled error event" straight to the console.
    client.on("error", (err) => redisLogger.error({ err }, "redis connection error"));
    client.on("reconnecting", (delayMs: number) =>
      redisLogger.warn({ delayMs }, "redis reconnecting"),
    );
    g.__fpRedis = client;
  }
  return g.__fpRedis;
}
