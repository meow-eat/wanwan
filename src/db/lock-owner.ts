import { eq } from "drizzle-orm";

import { groups, users } from "./schema";
import type { Tx } from "./scope";

/** Whose things are counted against a limit: one person, or one group. */
export type Owner = { groupId: string } | { userId: string };

/**
 * Two requests adding the last allowed item at once must not both succeed. Locking the owner's row
 * makes the second one wait, then count again.
 */
export async function lockOwner(tx: Tx, owner: Owner) {
  if ("groupId" in owner) {
    await tx
      .select({ id: groups.id })
      .from(groups)
      .where(eq(groups.id, owner.groupId))
      .for("update");
  } else {
    await tx.select({ id: users.id }).from(users).where(eq(users.id, owner.userId)).for("update");
  }
}
