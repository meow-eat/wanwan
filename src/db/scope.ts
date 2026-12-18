import { and, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import { alias, QueryBuilder } from "drizzle-orm/pg-core";

import type { Db } from "./client";
import { groupInvites, groupMembers, groups } from "./schema";

/** The transaction handle drizzle passes to `db.transaction`; it has no exported name. */
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

/**
 * What a user may see, as conditions to put in `where`. Row level security enforces the same rules
 * underneath (docs/decisions/005-row-level-security.md): a query that forgets its `where` returns
 * nothing it should not, and these conditions keep the intent visible in the code.
 *
 * Every condition is built by a function because a query builder must not be reused between
 * statements.
 */
export function scope(userId: string, now: Date) {
  const mine = alias(groupMembers, "mine");
  const qb = new QueryBuilder();
  const myGroupIds = () =>
    qb
      .select({ id: mine.groupId })
      .from(mine)
      .where(and(eq(mine.userId, userId), isNull(mine.leftAt)));
  // Groups archived while the user was in them (`left_with_group`, as in `app_can_read_archive`),
  // until `purge_after`. The same cut-off is in `app_can_read_archive`, which reads `app.now`
  // (docs/decisions/008-leave-delete-restore.md).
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
  // `groups.owner_id` decides who owns a group, the same as `app_is_owner` in the database.
  const ownedGroupIds = () =>
    qb
      .select({ id: groups.id })
      .from(groups)
      .where(and(eq(groups.ownerId, userId), inArray(groups.id, myGroupIds())));

  return {
    groups: or(inArray(groups.id, myGroupIds()), inArray(groups.id, archivedGroupIds())),
    groupMembers: or(
      inArray(groupMembers.groupId, myGroupIds()),
      inArray(groupMembers.groupId, archivedGroupIds()),
    ),
    groupInvites: inArray(groupInvites.groupId, ownedGroupIds()),
  };
}

export type Scope = ReturnType<typeof scope>;

/**
 * The way to query shared data. The user is set for this transaction only (`true`), so it cannot
 * stay on a pooled connection.
 */
export function scoped<T>(
  db: Db,
  userId: string,
  run: (tx: Tx, visible: Scope) => Promise<T>,
  now: Date,
) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.user_id', ${userId}, true)`);
    // The policies use the same clock as `scope()`, so the 30 day cut-off agrees in both places.
    await tx.execute(sql`select set_config('app.now', ${now.toISOString()}, true)`);
    return run(tx, scope(userId, now));
  });
}
