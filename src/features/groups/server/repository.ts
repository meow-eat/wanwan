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

  color: groupMembers.color,
  ownerId: groups.ownerId,
};

const myMembership = (userId: string) =>
  and(eq(groupMembers.groupId, groups.id), eq(groupMembers.userId, userId));

/** A duo whose link nobody has used yet stays hidden from lists (decisions/009). */
const isListed = sql`(${groups.kind} <> 'duo' or (
  select count(*) from ${groupMembers} gm
  where gm.group_id = ${groups.id} and gm.left_at is null) >= 2)`;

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
        isListed,
        page.after ? gt(groups.id, page.after) : undefined,
      ),
    )
    .orderBy(asc(groups.id))
    .limit(page.limit);
}

export async function selectGroup(tx: Tx, visible: Scope, userId: string, groupId: string) {
  const [group] = await tx
    .select(summary)
    .from(groups)
    .innerJoin(groupMembers, myMembership(userId))
    .where(and(eq(groups.id, groupId), visible.groups));
  return group;
}

export function selectArchivedGroups(tx: Tx, visible: Scope, userId: string) {
  return tx
    .select(summary)
    .from(groups)
    .innerJoin(groupMembers, myMembership(userId))
    .where(and(visible.groups, eq(groups.status, "archived")))
    .orderBy(desc(groups.archivedAt), asc(groups.id));
}

export function selectMembers(tx: Tx, visible: Scope, groupIds: string[]) {
  return tx
    .select({
      groupId: groupMembers.groupId,
      userId: groupMembers.userId,
      nickname: users.nickname,
      avatarPath: users.avatarPath,
    })
    .from(groupMembers)
    .innerJoin(users, eq(users.id, groupMembers.userId))
    .where(
      and(
        inArray(groupMembers.groupId, groupIds),
        or(isNull(groupMembers.leftAt), eq(groupMembers.leftWithGroup, true)),
        visible.groupMembers,
      ),
    )
    .orderBy(asc(groupMembers.joinedAt), asc(groupMembers.userId));
}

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
        and ${groups.status} = 'active' and ${isListed})`,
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

/** Only ever the caller's own row: the private name is never read for the other person. */
export async function updateMemberPartnerNickname(
  tx: Tx,
  groupId: string,
  userId: string,
  partnerNickname: string | null,
) {
  await tx
    .update(groupMembers)
    .set({ partnerNickname })
    .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
}

/** The archive columns are not writable by the app role, so the database function does it. */
export async function archiveDuo(tx: Tx, groupId: string, now: Date, purgeAfter: Date) {
  const { rows } = await tx.execute<{ ok: boolean }>(sql`
    select app_unpair_duo(${groupId}::uuid, ${now.toISOString()}::timestamptz,
      ${purgeAfter.toISOString()}::timestamptz) as ok
  `);
  return rows[0]?.ok === true;
}
