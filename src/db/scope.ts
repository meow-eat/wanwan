import { and, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import { alias, QueryBuilder } from "drizzle-orm/pg-core";

import type { Db } from "./client";
import { groupInvites, groupMembers, groups } from "./schema";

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

export function scoped<T>(
  db: Db,
  userId: string,
  run: (tx: Tx, visible: Scope) => Promise<T>,
  now: Date,
) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.user_id', ${userId}, true)`);

    await tx.execute(sql`select set_config('app.now', ${now.toISOString()}, true)`);
    return run(tx, scope(userId, now));
  });
}
