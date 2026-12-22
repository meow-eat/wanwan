import { and, eq, gt, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { alias, QueryBuilder } from "drizzle-orm/pg-core";

import type { Db } from "./client";
import { events, groupInvites, groupMembers, groups } from "./schema";

export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export function scope(userId: string, now: Date) {
  const mine = alias(groupMembers, "mine");
  const qb = new QueryBuilder();
  const myGroupIds = () =>
    qb
      .select({ id: mine.groupId })
      .from(mine)
      .where(and(eq(mine.userId, userId), isNull(mine.leftAt)));

  const archivedGroupIds = () =>
    qb
      .select({ id: groups.id })
      .from(groups)
      .innerJoin(mine, eq(mine.groupId, groups.id))
      .where(
        and(
          eq(mine.userId, userId),
          eq(groups.status, "archived"),
          eq(mine.leftWithGroup, true),
          gt(groups.purgeAfter, now),
        ),
      );

  const ownedGroupIds = () =>
    qb
      .select({ id: groups.id })
      .from(groups)
      .where(and(eq(groups.ownerId, userId), inArray(groups.id, myGroupIds())));

  // The other person of an active duo. They see our personal events in full (SPEC, Users and groups).
  const partner = alias(groupMembers, "partner");
  const duoPartnerIds = () =>
    qb
      .select({ id: partner.userId })
      .from(mine)
      .innerJoin(groups, eq(groups.id, mine.groupId))
      .innerJoin(partner, eq(partner.groupId, mine.groupId))
      .where(
        and(
          eq(mine.userId, userId),
          isNull(mine.leftAt),
          eq(groups.kind, "duo"),
          eq(groups.status, "active"),
          isNull(partner.leftAt),
          ne(partner.userId, userId),
        ),
      );

  return {
    /**
     * Whose events this person may read. Hidden is for the creator alone: nobody else sees it,
     * not even as Busy. Soft-deleted rows are left to the query (the creator's list skips them too).
     */
    events: or(
      eq(events.ownerId, userId),
      and(
        eq(events.hidden, false),
        or(
          inArray(events.groupId, myGroupIds()),
          inArray(events.groupId, archivedGroupIds()),
          and(isNull(events.groupId), inArray(events.ownerId, duoPartnerIds())),
        ),
      ),
    ),
    groups: or(inArray(groups.id, myGroupIds()), inArray(groups.id, archivedGroupIds())),
    groupMembers: or(
      inArray(groupMembers.groupId, myGroupIds()),
      inArray(groupMembers.groupId, archivedGroupIds()),
    ),
    groupInvites: inArray(groupInvites.groupId, ownedGroupIds()),
  };
}

export type Scope = ReturnType<typeof scope>;

export function scoped<T>(
  db: Db,
  userId: string,
  run: (tx: Tx, visible: Scope) => Promise<T>,
  now: Date,
) {
  return db.transaction(async (tx) => {
    // One statement, not two: Today is held to a small number of queries.
    await tx.execute(
      sql`select set_config('app.user_id', ${userId}, true), set_config('app.now', ${now.toISOString()}, true)`,
    );
    return run(tx, scope(userId, now));
  });
}
