import "server-only";

import { z } from "zod";

import { config } from "@/config";
import { copy } from "@/copy";
import type { Db } from "@/db/client";
import { scoped } from "@/db/scope";
import type { Clock } from "@/domain/clock";
import { addDays } from "@/domain/days";
import * as groupsRepo from "@/features/groups/server/repository";
import { AppError } from "@/lib/errors";

import * as repo from "./repository";

type Deps = { db: Db; clock: Clock };

export type MyPerson =
  | { state: "none" }
  | { state: "pending"; groupId: string }
  | {
      state: "active";
      groupId: string;
      since: Date;
      person: { userId: string; nickname: string; privateName: string | null; displayName: string };
    };

/** Someone else's pending link is not "my person", so only the caller's own rows are read. */
export async function getMyPerson(db: Db, userId: string, now: Date): Promise<MyPerson> {
  const row = await scoped(db, userId, (tx, visible) => repo.selectMyDuo(tx, visible, userId), now);
  if (!row) return { state: "none" };
  if (!row.personId || !row.personNickname) return { state: "pending", groupId: row.groupId };
  return {
    state: "active",
    groupId: row.groupId,
    since: row.since,
    person: {
      userId: row.personId,
      nickname: row.personNickname,
      privateName: row.privateName,
      displayName: row.privateName ?? row.personNickname,
    },
  };
}

/**
 * Makes the duo group the link will belong to, hidden until someone accepts. Asking again while
 * the link is still unused returns the same group. The database trigger is the final guard for
 * "one person at a time"; this check gives the friendly answer first.
 */
export async function startDuo(db: Db, userId: string, now: Date) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      await groupsRepo.lockUser(tx, userId);
      const existing = await repo.selectMyDuo(tx, visible, userId);
      if (existing?.personId) throw new AppError("HAS_PERSON");
      if (existing) return { id: existing.groupId };
      if ((await groupsRepo.countActiveGroups(tx, userId)) >= config.group.maxPerUser) {
        throw new AppError("GROUP_LIMIT");
      }
      const group = await groupsRepo.insertGroup(tx, {
        kind: "duo",
        name: copy.myPerson.groupName,
        ownerId: userId,
      });
      await groupsRepo.insertMember(tx, { groupId: group.id, userId, role: "owner" });
      return group;
    },
    now,
  );
}

/** Removes my person: archives the duo for the keep period. Either of the two can do it. */
export async function unpairDuo({ db, clock }: Deps, userId: string, groupId: string) {
  if (!z.uuid().safeParse(groupId).success) throw new AppError("NOT_FOUND");
  const now = clock.now();
  const done = await scoped(
    db,
    userId,
    (tx) => repo.archiveDuo(tx, groupId, now, addDays(now, config.duo.keepDays)),
    now,
  );
  if (!done) throw new AppError("NOT_FOUND");
}
