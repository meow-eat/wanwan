import "server-only";

import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";

import { getCategory, listCategories } from "./service";

/** What the two category pages share: the list as plain data a client component can take. */
export async function loadCategoryPage(userId: string, groupId?: string) {
  const { categories, canEdit } = await listCategories(getDb(), userId, groupId, systemClock.now());
  return {
    canEdit,
    // Only what a row shows, so nothing else is sent to the browser.
    categories: categories.map(({ id, name, color, wishCount, eventCount }) => ({
      id,
      name,
      color,
      wishCount,
      eventCount,
    })),
  };
}

/** One category as plain data for the edit form. `groupId` is where it belongs, if a group. */
export async function loadCategory(userId: string, id: string) {
  const { category, groupId, canEdit } = await getCategory(getDb(), userId, id, systemClock.now());
  return {
    groupId,
    canEdit,
    category: { ...category, updatedAt: category.updatedAt.toISOString() },
  };
}
