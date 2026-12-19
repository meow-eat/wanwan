import "server-only";

import { and, desc, eq, gt, isNull, or, sql } from "drizzle-orm";

import { config } from "@/config";
import type { Db } from "@/db/client";
import { groupInvites } from "@/db/schema";
import type { Scope, Tx } from "@/db/scope";
import type { GroupKind } from "@/domain/enums";

export async function insertInvite(tx: Tx, values: typeof groupInvites.$inferInsert) {
  const [invite] = await tx
    .insert(groupInvites)
    .values(values)
    .returning({ id: groupInvites.id, expiresAt: groupInvites.expiresAt });
  if (!invite) throw new Error("Invite insert returned nothing");
  return invite;
}

/** Links that still work, newest first. Only the owner can see any (row level security). */
export function selectActiveInvites(tx: Tx, visible: Scope, groupId: string, now: Date) {
  return tx
    .select({
      id: groupInvites.id,
      expiresAt: groupInvites.expiresAt,
      usedCount: groupInvites.usedCount,
      createdAt: groupInvites.createdAt,
    })
    .from(groupInvites)
    .where(
      and(
        visible.groupInvites,
        eq(groupInvites.groupId, groupId),
        isNull(groupInvites.revokedAt),
        or(isNull(groupInvites.expiresAt), gt(groupInvites.expiresAt, now)),
      ),
    )
    .orderBy(desc(groupInvites.createdAt), desc(groupInvites.id));
}

export async function revokeInvite(tx: Tx, visible: Scope, inviteId: string, now: Date) {
  const rows = await tx
    .update(groupInvites)
    .set({ revokedAt: now })
    .where(and(visible.groupInvites, eq(groupInvites.id, inviteId), isNull(groupInvites.revokedAt)))
    .returning({ id: groupInvites.id });
  return rows.length > 0;
}

export async function revokeAllInvites(tx: Tx, groupId: string, now: Date) {
  await tx
    .update(groupInvites)
    .set({ revokedAt: now })
    .where(and(eq(groupInvites.groupId, groupId), isNull(groupInvites.revokedAt)));
}

type InvitePreview = {
  groupName: string;
  inviterNickname: string;
  memberCount: number;
  /** Set only when the viewer is already in the group. */
  memberGroupId: string | null;
  kind: GroupKind;
};

/** Visitors without a session use the database function, not the tables (decisions/005). */
export async function findInvitePreview(db: Pick<Db, "execute">, tokenHash: string, now: Date) {
  const { rows } = await db.execute<InvitePreview>(sql`
    select group_name as "groupName", inviter_nickname as "inviterNickname",
      member_count as "memberCount", member_group_id as "memberGroupId", kind
    from app_invite_preview(${tokenHash}, ${now.toISOString()}::timestamptz)
  `);
  return rows[0];
}

export const joinOutcomes = [
  "joined",
  "already_member",
  "full",
  "group_limit",
  "unavailable",
  "has_person",
  "inviter_limit",
  "own_link",
] as const;
export type JoinOutcome = (typeof joinOutcomes)[number];

/** All the checks and the insert run inside the database function (migration 0005). */
export async function joinByInvite(tx: Tx, tokenHash: string, now: Date) {
  const { rows } = await tx.execute<{ outcome: JoinOutcome; groupId: string | null }>(sql`
    select outcome, group_id as "groupId"
    from app_join_invite(${tokenHash}, ${now.toISOString()}::timestamptz,
      ${config.group.maxMembers}, ${config.group.maxPerUser})
  `);
  const row = rows[0];
  if (!row) throw new Error("Join function returned nothing");
  return row;
}
