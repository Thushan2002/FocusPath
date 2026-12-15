import type { Redis } from "ioredis";
import { describe, expect, it, vi } from "vitest";
import { consume } from "./rate-limiter";

const rule = { window: 60, max: 2 };
const fakeRedis = (r: Partial<Redis>) => r as Redis;

describe("consume", () => {
  it("uses the Redis counter when Redis is ready", async () => {
    const r = fakeRedis({ status: "ready", eval: vi.fn().mockResolvedValue([3, 42_000]) });
    expect(await consume(r, "redis-ok", rule)).toEqual({ allowed: false, retryAfter: 42 });
  });

  it("falls back to an in-memory limit instead of throwing when Redis errors", async () => {
    const r = fakeRedis({ status: "ready", eval: vi.fn().mockRejectedValue(new Error("ECONNREFUSED")) });
    expect((await consume(r, "redis-err", rule)).allowed).toBe(true);
    expect((await consume(r, "redis-err", rule)).allowed).toBe(true);
    const third = await consume(r, "redis-err", rule);
    expect(third.allowed).toBe(false);
    expect(third.retryAfter).toBeGreaterThan(0);
  });

  it("doesn't wait on a disconnected client", async () => {
    const evalFn = vi.fn(() => new Promise(() => {}));
    const r = fakeRedis({ status: "reconnecting", eval: evalFn as unknown as Redis["eval"] });
    expect((await consume(r, "redis-down", rule)).allowed).toBe(true);
    expect(evalFn).not.toHaveBeenCalled();
  });

  it("times out a hung Redis command", async () => {
    const r = fakeRedis({ status: "ready", eval: vi.fn(() => new Promise(() => {})) as unknown as Redis["eval"] });
    expect((await consume(r, "redis-hung", rule)).allowed).toBe(true);
  });
});
