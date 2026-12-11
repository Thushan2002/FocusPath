import pino from "pino";

/**
 * Browser logger (pino's browser build). Use only in client components; server code uses
 * `@/server/logging`. Debug output is dropped in production builds.
 */
export const clientLogger = pino({
  level: process.env.NODE_ENV === "production" ? "warn" : "debug",
  browser: { asObject: true, serialize: true },
  base: { app: "web-client" },
});
