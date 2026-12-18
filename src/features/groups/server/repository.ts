import "server-only";

import { and, asc, desc, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";

import { isCurrent } from "@/db/optimistic";
import { groupMembers, groups, users } from "@/db/schema";
import type { Scope, Tx } from "@/db/scope";

const summary = {
  id: groups.id,
  kind: groups.kind,
  name: groups.name,
  status: groups.status,
  archivedAt: groups.archivedAt,
  purgeAfter: groups.purgeAfter,
  updatedAt: groups.updatedAt,
  /** Each member's own choice. */
  color: groupMembers.color,
  ownerId: groups.ownerId,
};

const myMembership = (userId: string) =>
  and(eq(groupMembers.groupId, groups.id), eq(groupMembers.userId, userId));

/** Active groups only. UUIDv7 ids sort by creation time, so the id is the cursor. */
export function selectGroups(
  tx: Tx,
  visible: Scope,
  userId: string,
  page: { after?: string; limit: number },
) {
  return tx
    .select(summary)
    .from(groups)
    .innerJoin(groupMembers, myMembership(userId))
    .where(
      and(
        visible.groups,
        eq(groups.status, "active"),
        page.after ? gt(groups.id, page.after) : undefined,
      ),
    )
    .orderBy(asc(groups.id))
    .limit(page.limit);
}

/** An archive is readable until `purge_after`, even before the purge job has removed it. */
const isReadable = (now: Date) => or(eq(groups.status, "active"), gt(groups.purgeAfter, now));

export async function selectGroup(
  tx: Tx,
  visible: Scope,
  userId: string,
  groupId: string,
  now: Date,
) {
  const [group] = await tx
    .select(summary)
    .from(groups)
    .innerJoin(groupMembers, myMembership(userId))
    .where(and(eq(groups.id, groupId), visible.groups, isReadable(now)));
  return group;
}

/** Groups deleted (or emptied) while the user was in them, still inside their 30 days. */
export function selectArchivedGroups(tx: Tx, visible: Scope, userId: string, now: Date) {
  return tx
    .select(summary)
    .from(groups)
    .innerJoin(groupMembers, myMembership(userId))
    .where(and(visible.groups, eq(groups.status, "archived"), gt(groups.purgeAfter, now)))
    .orderBy(desc(groups.archivedAt), asc(groups.id));
}

/**
 * Members of several groups at once, oldest first: those still in an active group, and those who
 * were in an archived one at deletion (their `left_at` is the group's `archived_at`).
 */
export function selectMembers(tx: Tx, visible: Scope, groupIds: string[]) {
  return tx
    .select({
      groupId: groupMembers.groupId,
      userId: groupMembers.userId,
      nickname: users.nickname,
    })
    .from(groupMembers)
    .innerJoin(users, eq(users.id, groupMembers.userId))
    .innerJoin(groups, eq(groups.id, groupMembers.groupId))
    .where(
      and(
        inArray(groupMembers.groupId, groupIds),
        or(isNull(groupMembers.leftAt), eq(groupMembers.leftAt, groups.archivedAt)),
        visible.groupMembers,
      ),
    )
    .orderBy(asc(groupMembers.joinedAt), asc(groupMembers.userId));
}

/** Held until the transaction ends, so parallel requests from one user take turns. */
export async function lockUser(tx: Tx, userId: string) {
  await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
}

export function countActiveGroups(tx: Tx, userId: string) {
  return tx.$count(
    groupMembers,
    and(
      eq(groupMembers.userId, userId),
      isNull(groupMembers.leftAt),
      sql`exists (select 1 from ${groups} where ${groups.id} = ${groupMembers.groupId}
        and ${groups.status} = 'active')`,
    ),
  );
}

export async function insertGroup(tx: Tx, values: typeof groups.$inferInsert) {
  const [group] = await tx.insert(groups).values(values).returning({ id: groups.id });
  if (!group) throw new Error("Group insert returned nothing");
  return group;
}

export async function insertMember(tx: Tx, values: typeof groupMembers.$inferInsert) {
  await tx.insert(groupMembers).values(values);
}

/** Only changes the group if nobody saved since `expected`; see `db/optimistic.ts`. */
export function updateGroupName(tx: Tx, groupId: string, name: string, expected: Date, now: Date) {
  return tx
    .update(groups)
    .set({ name, updatedAt: now })
    .where(and(eq(groups.id, groupId), isCurrent(groups.updatedAt, expected)))
    .returning({ id: groups.id });
}

export async function updateMemberColor(tx: Tx, groupId: string, userId: string, color: string) {
  await tx
    .update(groupMembers)
    .set({ color })
    .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
}

/**
 * The three changes the app role cannot write itself run as database functions that check the
 * caller and lock the group (drizzle/0006, docs/decisions/007).
 */
export async function leaveGroup(tx: Tx, groupId: string, now: Date, purgeAfter: Date) {
  const { rows } = await tx.execute<{ outcome: "left" | "archived" | null }>(sql`
    select app_leave_group(${groupId}::uuid, ${now.toISOString()}::timestamptz,
      ${purgeAfter.toISOString()}::timestamptz) as outcome
  `);
  return rows[0]?.outcome ?? null;
}

export async function archiveGroup(tx: Tx, groupId: string, now: Date, purgeAfter: Date) {
  const { rows } = await tx.execute<{ done: boolean }>(sql`
    select app_delete_group(${groupId}::uuid, ${now.toISOString()}::timestamptz,
      ${purgeAfter.toISOString()}::timestamptz) as done
  `);
  return rows[0]?.done === true;
}

export async function restoreGroup(tx: Tx, groupId: string, now: Date, maxGroups: number) {
  const { rows } = await tx.execute<{ outcome: "restored" | "limit" | null; skipped: number }>(sql`
    select outcome, skipped
    from app_restore_group(${groupId}::uuid, ${now.toISOString()}::timestamptz, ${maxGroups}::int)
  `);
  return rows[0] ?? { outcome: null, skipped: 0 };
}
