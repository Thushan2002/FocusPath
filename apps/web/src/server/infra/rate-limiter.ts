import "server-only";
import type { Redis } from "ioredis";
import { createLogger } from "@/server/logging";

const log = createLogger("rate-limiter");

// Fixed-window counter; INCR + PEXPIRE in one script so concurrent requests can't race.
const CONSUME = `
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
local ttl = redis.call('PTTL', KEYS[1])
return {n, ttl}
`;

/** How long to wait for Redis before falling back. The shared client never fails a
 *  command on its own while disconnected (`maxRetriesPerRequest: null`, needed by BullMQ). */
const REDIS_TIMEOUT_MS = 500;

export interface Rule {
  /** seconds */
  window: number;
  max: number;
}

export interface ConsumeResult {
  allowed: boolean;
  retryAfter: number | null;
}

/**
 * Counts one hit against `key`. When Redis is down, slow or erroring, falls back to a
 * per-process in-memory counter: limits keep working (per instance) and requests are
 * neither failed with a 500 nor left hanging until Redis comes back.
 */
export async function consume(r: Redis, key: string, rule: Rule): Promise<ConsumeResult> {
  if (r.status !== "ready") {
    warnFallback(new Error(`redis status: ${r.status}`));
    return consumeInMemory(key, rule);
  }
  try {
    const [n, ttl] = await withTimeout(
      r.eval(CONSUME, 1, `rl:${key}`, String(rule.window * 1000)) as Promise<[number, number]>,
      REDIS_TIMEOUT_MS,
    );
    if (n <= rule.max) return { allowed: true, retryAfter: null };
    return { allowed: false, retryAfter: Math.max(1, Math.ceil(ttl / 1000)) };
  } catch (err) {
    warnFallback(err);
    return consumeInMemory(key, rule);
  }
}

// ---- in-memory fallback ----------------------------------------------------------------

const MAX_ENTRIES = 50_000;
const memory = new Map<string, { count: number; resetAt: number }>();

function consumeInMemory(key: string, rule: Rule): ConsumeResult {
  const now = Date.now();
  let entry = memory.get(key);
  if (!entry || now >= entry.resetAt) {
    if (memory.size >= MAX_ENTRIES) prune(now);
    entry = { count: 0, resetAt: now + rule.window * 1000 };
    memory.set(key, entry);
  }
  entry.count += 1;
  if (entry.count <= rule.max) return { allowed: true, retryAfter: null };
  return { allowed: false, retryAfter: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
}

function prune(now: number) {
  for (const [k, v] of memory) if (now >= v.resetAt) memory.delete(k);
  // Still full: drop the oldest entries (Map keeps insertion order).
  for (const k of memory.keys()) {
    if (memory.size < MAX_ENTRIES) break;
    memory.delete(k);
  }
}

// Log at most once a minute so an outage doesn't flood the logs.
let lastWarn = 0;
function warnFallback(err: unknown) {
  const now = Date.now();
  if (now - lastWarn < 60_000) return;
  lastWarn = now;
  log.error({ err }, "redis unavailable for rate limiting; using in-memory fallback");
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`redis timed out after ${ms}ms`)), ms);
    p.then(
      (v) => { clearTimeout(t); resolve(v); },
      (e) => { clearTimeout(t); reject(e); },
    );
  });
}
