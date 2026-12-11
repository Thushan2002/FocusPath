import "server-only";
import { tooManyRequests } from "@/lib/errors";
import { consume, type Rule } from "@/server/infra/rate-limiter";
import { redis } from "@/server/infra/redis";

/** Per-user rate limit for a named bucket. Throws a 429 `AppError` when exceeded. */
export async function rateLimit(userId: string, bucket: string, rule: Rule) {
  if (process.env.DISABLE_RATE_LIMIT === "1") return;
  const res = await consume(redis(), `${bucket}:${userId}`, rule);
  if (!res.allowed) throw tooManyRequests(res.retryAfter);
}
