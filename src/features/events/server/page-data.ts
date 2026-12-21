import "server-only";

import { notFound } from "next/navigation";
import { cache } from "react";

import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import type { CategoryColor } from "@/domain/enums";
import { plainDateIn } from "@/domain/zoned-time";
import { requireUser } from "@/features/auth/server/current-user";
import { listCategories } from "@/features/categories/server/service";
import { listGroups } from "@/features/groups/server/service";
import { AppError } from "@/lib/errors";

import { getEvent, type Viewer } from "./service";

type User = Awaited<ReturnType<typeof requireUser>>;

const viewerOf = (user: User): Viewer => ({
  id: user.id,
  timezone: user.timezone,
  hideByDefault: user.hideByDefault,
});

/** An event the person cannot see is a 404 page, the same as one that does not exist. */
export const requireEvent = cache(async (id: string) => {
  const user = await requireUser();
  try {
    return { user, event: await getEvent(getDb(), viewerOf(user), id, systemClock.now()) };
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  }
});

/** What the form needs besides the event: where it can go, and the categories to pick from. */
export async function loadFormChoices(user: User, groupId: string | null) {
  const db = getDb();
  const now = systemClock.now();
  const [{ groups }, own, ofGroup] = await Promise.all([
    listGroups(db, user.id, now),
    listCategories(db, user.id, undefined, now),
    groupId ? listCategories(db, user.id, groupId, now) : null,
  ]);
  // The color column is plain text; a CHECK in the database keeps it to the known names.
  const pick = ({ categories }: { categories: { id: string; name: string; color: string }[] }) =>
    categories.map(({ id, name, color }) => ({ id, name, color: color as CategoryColor }));
  return {
    groups: groups.map(({ id, name, kind, color }) => ({ id, name, kind, color })),
    ownCategories: pick(own),
    groupCategories: groupId && ofGroup ? { [groupId]: pick(ofGroup) } : {},
  };
}

/** Today in the person's zone: the day a new event starts on unless the link says otherwise. */
export const todayOf = (user: User) => plainDateIn(systemClock.now(), user.timezone);
