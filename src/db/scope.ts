import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { alias, QueryBuilder } from "drizzle-orm/pg-core";
import type { Db } from "./client";
import { groupInvites, groupMembers, groups } from "./schema";

export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

/** What a user may see, as conditions to put in `where`. RLS enforces the same underneath. */
export function scope(userId: string) {
  const mine = alias(groupMembers, "mine");
  const qb = new QueryBuilder();
  const myGroupIds = () =>
    qb
      .select({ id: mine.groupId })
      .from(mine)
      .where(and(eq(mine.userId, userId), isNull(mine.leftAt)));
  // `groups.owner_id` decides who owns a group, the same as `app_is_owner` in the database.
  const ownedGroupIds = () =>
    qb
      .select({ id: groups.id })
      .from(groups)
      .where(and(eq(groups.ownerId, userId), inArray(groups.id, myGroupIds())));

  return {
    groups: inArray(groups.id, myGroupIds()),
    groupMembers: inArray(groupMembers.groupId, myGroupIds()),
    groupInvites: inArray(groupInvites.groupId, ownedGroupIds()),
  };
}

export type Scope = ReturnType<typeof scope>;

/**
 * The way to query shared data. The user is set for this transaction only (`true`), so it cannot
 * stay on a pooled connection.
 */
export function scoped<T>(db: Db, userId: string, run: (tx: Tx, visible: Scope) => Promise<T>) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.user_id', ${userId}, true)`);
    return run(tx, scope(userId));
  });
}
