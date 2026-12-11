/**
 * Minimal structured logger. One place to swap in a real sink (Sentry, OpenTelemetry, …) later.
 * Production emits single-line JSON (log-aggregator friendly); development stays human-readable.
 */
type Level = "debug" | "info" | "warn" | "error";
type Context = Record<string, unknown>;

const isProd = process.env.NODE_ENV === "production";

function serializeError(err: unknown) {
  if (err instanceof Error) {
    const digest = (err as Error & { digest?: string }).digest;
    return {
      name: err.name,
      message: err.message,
      stack: err.stack,
      ...(digest ? { digest } : {}),
    };
  }
  return { value: err };
}

function write(level: Level, message: string, context?: Context) {
  const sink = level === "debug" ? console.debug : console[level];
  if (isProd && typeof window === "undefined") {
    const entry: Record<string, unknown> = {
      level,
      time: new Date().toISOString(),
      message,
      ...context,
    };
    if (context?.err !== undefined) entry.err = serializeError(context.err);
    sink(JSON.stringify(entry));
  } else {
    sink(`[${level}] ${message}`, ...(context ? [context] : []));
  }
}

export const logger = {
  debug: (message: string, context?: Context) => {
    if (!isProd) write("debug", message, context);
  },
  info: (message: string, context?: Context) => write("info", message, context),
  warn: (message: string, context?: Context) => write("warn", message, context),
  error: (message: string, context?: Context) => write("error", message, context),
};
