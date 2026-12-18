import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

import { enableAppLogin } from "../db/app-role";
import { testAppDatabaseUrl, testDatabaseUrl } from "./env";

/** Empties the test database and migrates it from scratch, which also proves migrations apply. */
export default async function resetDb() {
  const pool = new Pool({ connectionString: testDatabaseUrl });
  const db = drizzle(pool);
  try {
    await db.execute(sql`drop schema if exists public cascade`);
    await db.execute(sql`drop schema if exists drizzle cascade`);
    await db.execute(sql`create schema public`);
    await migrate(db, { migrationsFolder: "./drizzle" });
    await enableAppLogin(testDatabaseUrl, testAppDatabaseUrl);
  } catch (error) {
    throw new Error("Test database is not ready. Run `pnpm test:db:up` first.", { cause: error });
  } finally {
    await pool.end();
  }
}
