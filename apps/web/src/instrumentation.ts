import type { Instrumentation } from "next";

/**
 * Next.js instrumentation hook. Server-rendering, server-action and proxy errors that Next
 * captures itself are sent to the pino error logger (route handlers log via `route()`).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { logger } = await import("@/server/logging");
    logger.info({ nodeVersion: process.version }, "web server started");
  }
}

export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { logRequestError } = await import("@/server/logging");
  logRequestError(err, request, context);
};
