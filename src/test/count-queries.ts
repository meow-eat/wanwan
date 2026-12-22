import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import type { Db } from "@/db/client";

import { testAppDatabaseUrl } from "./env";

/** How many queries `run` sends, not counting begin and commit. */
export async function countQueries(run: (db: Db) => Promise<unknown>) {
  const queries: string[] = [];
  const pool = new Pool({ connectionString: testAppDatabaseUrl });
  try {
    await run(drizzle(pool, { logger: { logQuery: (query) => queries.push(query) } }));
  } finally {
    await pool.end();
  }
  return queries.filter((query) => query !== "begin" && query !== "commit").length;
}
