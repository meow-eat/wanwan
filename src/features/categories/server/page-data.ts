import "server-only";

import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";

import { listCategories } from "./service";

/** What the two category pages share: the list as plain data a client component can take. */
export async function loadCategoryPage(userId: string, groupId?: string) {
  const { categories, canEdit } = await listCategories(getDb(), userId, groupId, systemClock.now());
  return {
    canEdit,
    categories: categories.map((category) => ({
      ...category,
      updatedAt: category.updatedAt.toISOString(),
    })),
  };
}
