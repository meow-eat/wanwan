import "server-only";

import { eq } from "drizzle-orm";

import type { Db } from "@/db/client";
import { users } from "@/db/schema";

import type { UpdateMeInput } from "../schema";

export async function updateProfile(db: Db, userId: string, values: UpdateMeInput, now: Date) {
  await db
    .update(users)
    .set({ ...values, updatedAt: now })
    .where(eq(users.id, userId));
}
