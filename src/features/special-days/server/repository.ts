import "server-only";

import { and, asc, eq, isNotNull, or } from "drizzle-orm";

import type { Owner } from "@/db/lock-owner";
import { isCurrent } from "@/db/optimistic";
import { groups, specialDays } from "@/db/schema";
import type { Scope, Tx } from "@/db/scope";
import type { SpecialDayKind, SpecialDayRepeat } from "@/domain/enums";

/** What a screen needs. The creator and the owner columns are never sent. */
const columns = {
  id: specialDays.id,
  kind: specialDays.kind,
  name: specialDays.name,
  date: specialDays.date,
  repeat: specialDays.repeat,
  shared: isNotNull(specialDays.groupId).mapWith(Boolean),
  updatedAt: specialDays.updatedAt,
};

/**
 * Which special days this person may read: their own, and those of a duo they are in now. A removed
 * duo has no current members, so its days are unreadable until the same two people pair again.
 * Both joins are needed: `visible.groups` is written against the `groups` table.
 */
function readableBy(userId: string, visible: Scope) {
  return or(
    eq(specialDays.ownerId, userId),
    and(isNotNull(specialDays.groupId), eq(groups.status, "active"), visible.groups),
  );
}

export function selectReadable(tx: Tx, visible: Scope, userId: string) {
  return tx
    .select(columns)
    .from(specialDays)
    .leftJoin(groups, eq(groups.id, specialDays.groupId))
    .where(readableBy(userId, visible))
    .orderBy(asc(specialDays.date), asc(specialDays.id));
}

export async function selectOne(tx: Tx, visible: Scope, userId: string, id: string) {
  const [row] = await tx
    .select(columns)
    .from(specialDays)
    .leftJoin(groups, eq(groups.id, specialDays.groupId))
    .where(and(eq(specialDays.id, id), readableBy(userId, visible)));
  return row;
}

export function countOwned(tx: Tx, owner: Owner) {
  return tx.$count(
    specialDays,
    "groupId" in owner
      ? eq(specialDays.groupId, owner.groupId)
      : eq(specialDays.ownerId, owner.userId),
  );
}

export async function insertSpecialDay(
  tx: Tx,
  owner: Owner,
  values: {
    kind: SpecialDayKind;
    name: string;
    date: string;
    repeat: SpecialDayRepeat;
    createdBy: string;
  },
) {
  // The table calls a person's column `owner_id`; the shared `Owner` type says `userId`.
  const whose = "groupId" in owner ? { groupId: owner.groupId } : { ownerId: owner.userId };
  const [row] = await tx
    .insert(specialDays)
    .values({ ...whose, ...values })
    .returning(columns);
  if (!row) throw new Error("Special day insert returned nothing");
  return row;
}

export function updateSpecialDay(
  tx: Tx,
  id: string,
  changes: { name?: string; date?: string; repeat?: SpecialDayRepeat },
  expected: Date,
  now: Date,
) {
  return tx
    .update(specialDays)
    .set({ ...changes, updatedAt: now })
    .where(and(eq(specialDays.id, id), isCurrent(specialDays.updatedAt, expected)))
    .returning(columns);
}

export async function deleteSpecialDay(tx: Tx, id: string) {
  const rows = await tx
    .delete(specialDays)
    .where(eq(specialDays.id, id))
    .returning({ id: specialDays.id });
  return rows.length > 0;
}
