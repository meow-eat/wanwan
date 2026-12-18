import { type AnyColumn, type SQL, sql } from "drizzle-orm";

import { AppError } from "@/lib/errors";

/**
 * Optimistic locking for rows that several people can edit. Add this to the `WHERE` of the
 * `UPDATE` (not a read followed by a write), so two parallel saves cannot both win.
 *
 * Postgres keeps microseconds but a JavaScript `Date` only milliseconds, which is all the client
 * ever sees. The column is cut to milliseconds so the two sides compare at the same precision.
 */
export function isCurrent(updatedAt: AnyColumn, expected: Date): SQL {
  return sql`date_trunc('milliseconds', ${updatedAt}) = ${expected.toISOString()}::timestamptz`;
}

/** Call with the rows an `UPDATE ... RETURNING` gave back. No row means someone saved first. */
export function assertUpdated(rows: readonly unknown[]): void {
  if (rows.length === 0) throw new AppError("CONFLICT");
}
