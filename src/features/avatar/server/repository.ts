import "server-only";

import { and, eq, isNull } from "drizzle-orm";

import { groupMembers, users } from "@/db/schema";
import type { Scope, Tx } from "@/db/scope";

/** Locks the row, so two uploads from one user cannot both delete the same old files. */
export async function swapAvatarPath(tx: Tx, userId: string, next: string | null, now: Date) {
  const [current] = await tx
    .select({ avatarPath: users.avatarPath })
    .from(users)
    .where(eq(users.id, userId))
    .for("update");
  await tx.update(users).set({ avatarPath: next, updatedAt: now }).where(eq(users.id, userId));
  return current?.avatarPath ?? null;
}

/** True for yourself and for current members of a group you are in. */
export async function canSeeUser(tx: Tx, visible: Scope, viewerId: string, targetId: string) {
  if (viewerId === targetId) return true;
  const [shared] = await tx
    .select({ userId: groupMembers.userId })
    .from(groupMembers)
    .where(
      and(eq(groupMembers.userId, targetId), isNull(groupMembers.leftAt), visible.groupMembers),
    )
    .limit(1);
  return Boolean(shared);
}

export async function selectAvatarPath(tx: Tx, userId: string) {
  const [row] = await tx
    .select({ avatarPath: users.avatarPath })
    .from(users)
    .where(eq(users.id, userId));
  return row?.avatarPath ?? null;
}
