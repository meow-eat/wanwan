import { eq } from "drizzle-orm";

import type { Db } from "./client";
import { storedFiles } from "./schema";

export async function upsertFile(db: Db, key: string, data: Buffer) {
  await db
    .insert(storedFiles)
    .values({ key, data })
    .onConflictDoUpdate({ target: storedFiles.key, set: { data } });
}

export async function selectFile(db: Db, key: string): Promise<Buffer | null> {
  const [row] = await db
    .select({ data: storedFiles.data })
    .from(storedFiles)
    .where(eq(storedFiles.key, key));
  return row?.data ?? null;
}

export async function deleteFile(db: Db, key: string) {
  await db.delete(storedFiles).where(eq(storedFiles.key, key));
}
