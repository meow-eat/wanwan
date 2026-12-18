import "server-only";

import { notFound } from "next/navigation";
import { cache } from "react";

import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import { requireUser } from "@/features/auth/server/current-user";
import { AppError } from "@/lib/errors";

import { getGroup } from "./service";

/** For Server Components. Cached so a layout and its page load the group once. */
export const requireGroup = cache(async (groupId: string) => {
  const user = await requireUser();
  try {
    return { user, group: await getGroup(getDb(), user.id, groupId, systemClock.now()) };
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  }
});
