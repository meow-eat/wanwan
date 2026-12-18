import "server-only";

import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { groupMembers, groups, users } from "@/db/schema";
import type { Scope, Tx } from "@/db/scope";

/**
 * The caller's open duo, with the other person if there is one. `partnerNickname` comes from the
 * caller's own row only: the other row's private name is never selected (decisions/009).
 */
export async function selectMyDuo(tx: Tx, visible: Scope, userId: string) {
  const other = alias(groupMembers, "other");
  const [row] = await tx
    .select({
      groupId: groups.id,
      privateName: groupMembers.partnerNickname,
      personId: other.userId,
      personNickname: users.nickname,
      since: sql<Date>`greatest(${groupMembers.joinedAt}, ${other.joinedAt})`.mapWith(
        groupMembers.joinedAt,
      ),
    })
    .from(groupMembers)
    .innerJoin(
      groups,
      and(eq(groups.id, groupMembers.groupId), eq(groups.kind, "duo"), eq(groups.status, "active")),
    )
    .leftJoin(
      other,
      and(eq(other.groupId, groups.id), ne(other.userId, userId), isNull(other.leftAt)),
    )
    .leftJoin(users, eq(users.id, other.userId))
    .where(and(eq(groupMembers.userId, userId), isNull(groupMembers.leftAt), visible.groupMembers));
  return row;
}

/** The archive columns are not writable by the app role, so the database function does it. */
export async function archiveDuo(tx: Tx, groupId: string, now: Date, purgeAfter: Date) {
  const { rows } = await tx.execute<{ ok: boolean }>(sql`
    select app_unpair_duo(${groupId}::uuid, ${now.toISOString()}::timestamptz,
      ${purgeAfter.toISOString()}::timestamptz) as ok
  `);
  return rows[0]?.ok === true;
}
