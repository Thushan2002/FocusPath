import "server-only";
import { createRequire } from "node:module";
import pino, { type DestinationStream, type Level, type Logger } from "pino";
import type PinoPretty from "pino-pretty";
import { getRequestContext } from "./request-context";

const LEVELS: readonly Level[] = ["fatal", "error", "warn", "info", "debug", "trace"];
const isProd = process.env.NODE_ENV === "production";

function resolveLevel(): Level | "silent" {
  const raw = process.env.LOG_LEVEL?.toLowerCase();
  if (raw === "silent" || LEVELS.includes(raw as Level)) return raw as Level | "silent";
  if (process.env.NODE_ENV === "test") return "silent";
  return isProd ? "info" : "debug";
}

/**
 * Human-readable output in development. Loaded lazily (pino-pretty is a dev dependency) and run
 * as a synchronous stream rather than a worker-thread transport, which Next's bundler can't host.
 */
function devStream(): DestinationStream | undefined {
  if (isProd) return undefined;
  try {
    const pretty = createRequire(import.meta.url)("pino-pretty") as typeof PinoPretty;
    return pretty({
      colorize: true,
      sync: true,
      translateTime: "SYS:HH:MM:ss.l",
      ignore: "pid,hostname",
    });
  } catch {
    return undefined; // fall back to JSON on stdout
  }
}

function createRootLogger(): Logger {
  return pino(
    {
      level: resolveLevel(),
      base: { service: "web", env: process.env.NODE_ENV },
      timestamp: pino.stdTimeFunctions.isoTime,
      formatters: { level: (label) => ({ level: label }) },
      serializers: { err: pino.stdSerializers.err, error: pino.stdSerializers.err },
      // Never let credentials reach the logs, whatever a caller passes in.
      redact: {
        paths: [
          "password",
          "*.password",
          "token",
          "*.token",
          "secret",
          "*.secret",
          "headers.authorization",
          "headers.cookie",
          'headers["set-cookie"]',
          'headers["x-ai-secret"]',
        ],
        censor: "[redacted]",
      },
      // Attach the current request's id / user to every line logged while handling it.
      mixin: () => {
        const ctx = getRequestContext();
        return ctx ? { requestId: ctx.requestId, userId: ctx.userId } : {};
      },
    },
    devStream(),
  );
}

const g = globalThis as unknown as { __fpLogger?: Logger };

/** Root application logger (one per process; survives dev hot reloads). Prefer a module logger. */
export const logger: Logger = (g.__fpLogger ??= createRootLogger());

/** A child logger tagged with the module that owns it. */
export function createLogger(module: string, bindings?: Record<string, unknown>): Logger {
  return logger.child({ module, ...bindings });
}
