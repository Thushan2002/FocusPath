import "server-only";
import { createLogger } from "./logger";

/** Dedicated logger for failures, so error lines can be routed/alerted on independently. */
export const errorLogger = createLogger("error");

type Context = Record<string, unknown>;

/** Logs an unexpected error with its stack and any extra context. */
export function logError(err: unknown, message: string, context?: Context) {
  errorLogger.error({ ...context, err }, message);
}

/** Logs an error that was handled (degraded gracefully) but is still worth knowing about. */
export function logHandledError(err: unknown, message: string, context?: Context) {
  errorLogger.warn({ ...context, err }, message);
}

function digestOf(err: unknown): string | undefined {
  return typeof err === "object" && err !== null && "digest" in err
    ? String(err.digest)
    : undefined;
}

/**
 * Errors Next.js captures itself (server component render, server actions, proxy). Called from
 * `instrumentation.ts#onRequestError`; route handlers are logged by `route()` instead.
 */
export function logRequestError(
  err: unknown,
  request: { path: string; method: string },
  context: { routePath: string; routeType: string; renderSource?: string },
) {
  errorLogger.error(
    {
      err,
      digest: digestOf(err),
      method: request.method,
      path: request.path,
      routePath: context.routePath,
      routeType: context.routeType,
      renderSource: context.renderSource,
    },
    "Unhandled server error",
  );
}
