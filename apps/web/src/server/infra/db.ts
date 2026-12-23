import "server-only";
import { createDb, schema, type Database } from "@focuspath/db";
import { env } from "@/config/env";

interface Cached {
  db: Database;
  close: () => Promise<void>;
  /** The schema module this instance was built from. */
  schema: typeof schema;
}

const g = globalThis as unknown as { __fpDb?: Cached };

/**
 * One pool per process (survives dev hot reloads). When a hot reload brings a new schema module
 * (someone edited packages/db), the instance is rebuilt: drizzle caches column names per table,
 * so an old instance would resolve newly added columns to `undefined`.
 */
export function db(): Database {
  const cached = g.__fpDb;
  if (cached?.schema === schema) return cached.db;
  const fresh = createDb(env().DATABASE_URL);
  g.__fpDb = { ...fresh, schema };
  // Dev only: let in-flight queries on the old pool finish, then release its connections.
  const close = cached?.close;
  if (typeof close === "function") setTimeout(() => void close(), 30_000).unref();
  return fresh.db;
}
