import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "../lib/env";

export type Db = NodePgDatabase;

export function createDb(url: string, options: { logQueries?: boolean } = {}) {
  const pool = new Pool({ connectionString: url });
  return { db: drizzle(pool, { logger: options.logQueries }), pool };
}

// Survives hot reload in dev, so reloading does not open a new pool each time.
const globalDb = globalThis as unknown as { wanwanDb?: ReturnType<typeof createDb> };

export function getDb(): Db {
  globalDb.wanwanDb ??= createDb(env().DATABASE_URL, {
    logQueries: process.env.LOG_QUERIES === "1",
  });
  return globalDb.wanwanDb.db;
}
