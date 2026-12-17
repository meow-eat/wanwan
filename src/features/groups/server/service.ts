import "server-only";
import { z } from "zod";
import type { Db } from "@/db/client";
import { scoped } from "@/db/scope";
import { AppError } from "@/lib/errors";
import { countMembers, selectGroup, selectGroups } from "./repository";

export function listGroups(db: Db, userId: string) {
  return scoped(db, userId, (tx, visible) => selectGroups(tx, visible));
}

/** Not yours and not there look the same, so ids cannot be probed. */
export async function getGroup(db: Db, userId: string, groupId: string) {
  if (!z.uuid().safeParse(groupId).success) throw new AppError("NOT_FOUND");
  return scoped(db, userId, async (tx, visible) => {
    const group = await selectGroup(tx, visible, groupId);
    if (!group) throw new AppError("NOT_FOUND");
    return { ...group, memberCount: await countMembers(tx, visible, groupId) };
  });
}
