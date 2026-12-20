import "server-only";

import { and, asc, count, eq, inArray, isNotNull, isNull, max, or, sql } from "drizzle-orm";

import { isCurrent } from "@/db/optimistic";
import { categories, events, groups, users, wishes } from "@/db/schema";
import type { Scope, Tx } from "@/db/scope";
import type { CategoryColor } from "@/domain/enums";

/** Whose categories: the person's own, or one group's. */
export type Owner = { groupId: string } | { userId: string };

const ownedBy = (owner: Owner) =>
  "groupId" in owner ? eq(categories.groupId, owner.groupId) : eq(categories.userId, owner.userId);

const columns = {
  id: categories.id,
  groupId: categories.groupId,
  name: categories.name,
  color: categories.color,
  sort: categories.sort,
  updatedAt: categories.updatedAt,
};

export function selectCategories(tx: Tx, owner: Owner) {
  return tx
    .select(columns)
    .from(categories)
    .where(ownedBy(owner))
    .orderBy(asc(categories.sort), asc(categories.id));
}

/**
 * How many events use each category, for the ones this person may see. A Hidden event of someone
 * else is not counted, or the number would tell the group that it exists.
 */
export async function countEvents(tx: Tx, userId: string, categoryIds: string[]) {
  if (categoryIds.length === 0) return new Map<string, number>();
  const rows = await tx
    .select({ id: events.categoryId, total: count() })
    .from(events)
    .where(
      and(
        inArray(events.categoryId, categoryIds),
        isNull(events.deletedAt),
        or(eq(events.ownerId, userId), eq(events.hidden, false)),
      ),
    )
    .groupBy(events.categoryId);
  return new Map(rows.map((row) => [row.id!, row.total]));
}

/**
 * The same for wishes. A private wish of the other person in a duo is not counted; a Together
 * wish has no visibility and is seen by both.
 */
export async function countWishes(tx: Tx, userId: string, categoryIds: string[]) {
  if (categoryIds.length === 0) return new Map<string, number>();
  const rows = await tx
    .select({ id: wishes.categoryId, total: count() })
    .from(wishes)
    .where(
      and(
        inArray(wishes.categoryId, categoryIds),
        isNull(wishes.deletedAt),
        or(eq(wishes.ownerId, userId), isNull(wishes.visibility), eq(wishes.visibility, "shared")),
      ),
    )
    .groupBy(wishes.categoryId);
  return new Map(rows.map((row) => [row.id!, row.total]));
}

/** A category the person may read: their own, or one of a group they can see. */
export async function selectCategory(tx: Tx, visible: Scope, userId: string, id: string) {
  const [row] = await tx
    .select(columns)
    .from(categories)
    .leftJoin(groups, eq(groups.id, categories.groupId))
    .where(
      and(
        eq(categories.id, id),
        or(eq(categories.userId, userId), and(isNotNull(categories.groupId), visible.groups)),
      ),
    );
  return row;
}

export function countCategories(tx: Tx, owner: Owner) {
  return tx.$count(categories, ownedBy(owner));
}

/** Two people adding the 20th category at once must not both succeed. */
export async function lockOwner(tx: Tx, owner: Owner) {
  if ("groupId" in owner) {
    await tx
      .select({ id: groups.id })
      .from(groups)
      .where(eq(groups.id, owner.groupId))
      .for("update");
  } else {
    await tx.select({ id: users.id }).from(users).where(eq(users.id, owner.userId)).for("update");
  }
}

export async function nextSort(tx: Tx, owner: Owner) {
  const [row] = await tx
    .select({ top: max(categories.sort) })
    .from(categories)
    .where(ownedBy(owner));
  return (row?.top ?? -1) + 1;
}

export async function insertCategory(
  tx: Tx,
  owner: Owner,
  values: { name: string; color: CategoryColor; sort: number },
) {
  const [row] = await tx
    .insert(categories)
    .values({ ...owner, ...values })
    .returning(columns);
  if (!row) throw new Error("Category insert returned nothing");
  return row;
}

export function updateCategory(
  tx: Tx,
  id: string,
  changes: { name?: string; color?: CategoryColor },
  expected: Date,
  now: Date,
) {
  return tx
    .update(categories)
    .set({ ...changes, updatedAt: now })
    .where(and(eq(categories.id, id), isCurrent(categories.updatedAt, expected)))
    .returning(columns);
}

export async function deleteCategory(tx: Tx, id: string) {
  const rows = await tx
    .delete(categories)
    .where(eq(categories.id, id))
    .returning({ id: categories.id });
  return rows.length > 0;
}

export async function selectIds(tx: Tx, owner: Owner) {
  const rows = await tx.select({ id: categories.id }).from(categories).where(ownedBy(owner));
  return rows.map((row) => row.id);
}

/** One statement for the whole order. `updated_at` stays, so a reorder never makes a rename stale. */
export async function updateSorts(tx: Tx, ids: string[]) {
  const cases = ids.map((id, index) => sql`when ${id}::uuid then ${index}::int`);
  await tx
    .update(categories)
    .set({ sort: sql`case ${categories.id} ${sql.join(cases, sql` `)} end` })
    .where(inArray(categories.id, ids));
}

/** Creates the five defaults once (see migration 0012). Nothing happens on the second call. */
export async function seedDefaults(
  tx: Tx,
  groupId: string | null,
  defaults: readonly { name: string; color: string }[],
) {
  const names = sql`array[${sql.join(
    defaults.map((item) => sql`${item.name}`),
    sql`, `,
  )}]::text[]`;
  const colors = sql`array[${sql.join(
    defaults.map((item) => sql`${item.color}`),
    sql`, `,
  )}]::text[]`;
  await tx.execute(sql`select app_seed_categories(${groupId}::uuid, ${names}, ${colors})`);
}
