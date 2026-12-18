import "server-only";

import { and, asc, eq, gt, inArray, isNull, sql } from "drizzle-orm";

import type { Db } from "@/db/client";
import { isCurrent } from "@/db/optimistic";
import { groupMembers, groups, users } from "@/db/schema";
import type { Scope, Tx } from "@/db/scope";

const summary = {
  id: groups.id,
  kind: groups.kind,
  name: groups.name,
  status: groups.status,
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

export async function selectGroup(tx: Tx, visible: Scope, userId: string, groupId: string) {
  const [group] = await tx
    .select(summary)
    .from(groups)
    .innerJoin(groupMembers, myMembership(userId))
    .where(and(eq(groups.id, groupId), visible.groups));
  return group;
}

/** Current members of several groups at once, oldest first. */
export function selectMembers(tx: Tx, visible: Scope, groupIds: string[]) {
  return tx
    .select({
      groupId: groupMembers.groupId,
      userId: groupMembers.userId,
      nickname: users.nickname,
    })
    .from(groupMembers)
    .innerJoin(users, eq(users.id, groupMembers.userId))
    .where(
      and(
        inArray(groupMembers.groupId, groupIds),
        isNull(groupMembers.leftAt),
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

type InvitePreview = { groupName: string; inviterNickname: string; memberCount: number };

/** For visitors without a session: goes through the database function, not the tables. */
export async function findInvitePreview(db: Db, tokenHash: string, now: Date) {
  const { rows } = await db.execute<InvitePreview>(sql`
    select group_name as "groupName", inviter_nickname as "inviterNickname",
      member_count as "memberCount"
    from app_invite_preview(${tokenHash}, ${now.toISOString()}::timestamptz)
  `);
  return rows[0];
}
