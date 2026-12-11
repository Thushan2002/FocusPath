import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";

/** Per-request data attached to every log line written while handling that request. */
export interface RequestContext {
  requestId: string;
  method?: string;
  path?: string;
  userId?: string;
}

// Process-wide singleton: Next bundles instrumentation and each route separately, and the root
// logger (also a global) must read the same store the route handlers write to.
const g = globalThis as unknown as { __fpRequestContext?: AsyncLocalStorage<RequestContext> };
const storage = (g.__fpRequestContext ??= new AsyncLocalStorage<RequestContext>());

export function runWithRequestContext<T>(ctx: RequestContext, fn: () => T): T {
  return storage.run(ctx, fn);
}

export function getRequestContext(): RequestContext | undefined {
  return storage.getStore();
}

/** Records the authenticated user once the session is resolved. */
export function setRequestUser(userId: string) {
  const ctx = storage.getStore();
  if (ctx) ctx.userId = userId;
}
