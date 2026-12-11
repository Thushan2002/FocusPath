import "server-only";
import { createLogger } from "./logger";
import { runWithRequestContext } from "./request-context";

/** Access log: one line per handled request. */
export const requestLogger = createLogger("http");

const REQUEST_ID_HEADER = "x-request-id";
const VALID_REQUEST_ID = /^[\w.-]{8,128}$/;

/** Reuse an upstream id (load balancer / proxy) when it looks sane, otherwise mint one. */
function requestIdFrom(req: Request): string {
  const incoming = req.headers.get(REQUEST_ID_HEADER);
  return incoming && VALID_REQUEST_ID.test(incoming) ? incoming : crypto.randomUUID();
}

function withRequestId(res: Response, requestId: string): Response {
  try {
    res.headers.set(REQUEST_ID_HEADER, requestId);
    return res;
  } catch {
    // Immutable headers (e.g. a fetched/redirect response): copy into a new Response.
    const headers = new Headers(res.headers);
    headers.set(REQUEST_ID_HEADER, requestId);
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  }
}

/**
 * Wraps a route handler: assigns a request id, runs the handler inside a request context (so every
 * log line carries `requestId`/`userId`), echoes `x-request-id` and writes one access-log line
 * with status and duration. 5xx → error, 4xx → warn, otherwise info.
 */
export function withRequestLogging<A extends unknown[]>(
  handler: (req: Request, ...rest: A) => Promise<Response>,
) {
  return async (req: Request, ...rest: A): Promise<Response> => {
    const requestId = requestIdFrom(req);
    const url = new URL(req.url);
    const ctx = { requestId, method: req.method, path: url.pathname };
    const start = performance.now();

    return runWithRequestContext(ctx, async () => {
      let status = 500;
      try {
        const res = await handler(req, ...rest);
        status = res.status;
        return withRequestId(res, requestId);
      } finally {
        const durationMs = Math.round(performance.now() - start);
        const entry = { method: ctx.method, path: ctx.path, status, durationMs };
        if (status >= 500) requestLogger.error(entry, "request failed");
        else if (status >= 400) requestLogger.warn(entry, "request completed");
        else requestLogger.info(entry, "request completed");
      }
    });
  };
}
