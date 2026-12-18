import { sql } from "drizzle-orm";

import { createDb } from "../db/client";
import { testDatabaseUrl } from "./env";

/** The owner role: for setting up and clearing data past row level security. */
export const owner = createDb(testDatabaseUrl);

export async function truncate(tables: string) {
  await owner.db.execute(sql.raw(`truncate ${tables} cascade`));
}
