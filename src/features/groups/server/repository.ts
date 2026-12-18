import "server-only";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { groupMembers, groups } from "@/db/schema";
import type { Scope, Tx } from "@/db/scope";

const summary = {
  id: groups.id,
  kind: groups.kind,
  name: groups.name,
  status: groups.status,
  updatedAt: groups.updatedAt,
};

/** Not paginated yet: a user can be in at most 20 groups. */
export function selectGroups(tx: Tx, visible: Scope) {
  return tx.select(summary).from(groups).where(visible.groups).orderBy(asc(groups.id));
}

export async function selectGroup(tx: Tx, visible: Scope, groupId: string) {
  const [group] = await tx
    .select(summary)
    .from(groups)
    .where(and(eq(groups.id, groupId), visible.groups));
  return group;
}

export async function countMembers(tx: Tx, visible: Scope, groupId: string) {
  return tx.$count(
    groupMembers,
    and(eq(groupMembers.groupId, groupId), isNull(groupMembers.leftAt), visible.groupMembers),
  );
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
