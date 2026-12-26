import "server-only";

import type { Db } from "@/db/client";
import { type Scope, scoped, type Tx } from "@/db/scope";
import { avatarVersionOf } from "@/domain/avatar-version";
import { holdEvent } from "@/features/events/server/repository";
import { loadVisible } from "@/features/events/server/service";
import { AppError } from "@/lib/errors";

import type { RsvpInput } from "../schema";
import * as repo from "./repository";

type EventRow = Awaited<ReturnType<typeof loadVisible>>;

/**
 * Only events shared into a friends group are answered (SPEC, RSVP). A Hidden one has nobody to
 * answer it, and one still being voted on has no date yet.
 */
function takesAnswers(row: EventRow): row is EventRow & { groupId: string } {
  return row.groupKind === "friends" && !row.hidden && row.status === "scheduled";
}

async function viewOf(tx: Tx, visible: Scope, userId: string, row: EventRow & { groupId: string }) {
  const rows = await repo.selectAnswers(tx, visible, row.groupId, row.id);
  return {
    mine: rows.find((member) => member.userId === userId)?.answer ?? null,
    closed: row.groupStatus === "archived",
    members: rows.map(({ avatarPath, ...member }) => ({
      ...member,
      // The photo route serves current members only, and a deleted group has none.
      avatarVersion:
        row.groupStatus !== "archived" || member.userId === userId
          ? avatarVersionOf(avatarPath)
          : null,
    })),
  };
}

export type RsvpView = Awaited<ReturnType<typeof viewOf>>;

/** `null` for an event that has no answers to give. */
export async function getRsvps(db: Db, userId: string, eventId: string, now: Date) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const row = await loadVisible(tx, visible, userId, eventId);
      return takesAnswers(row) ? viewOf(tx, visible, userId, row) : null;
    },
    now,
  );
}

export async function setRsvp(
  db: Db,
  userId: string,
  eventId: string,
  input: RsvpInput,
  now: Date,
) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const row = await loadVisible(tx, visible, userId, eventId);
      if (!takesAnswers(row)) throw new AppError("NOT_FOUND");
      if (row.groupStatus === "archived") throw new AppError("GROUP_ARCHIVED");
      // The answer was meant for the group the event was in; a move since then clears answers.
      const groupId = await holdEvent(tx, row.id);
      if (!groupId) throw new AppError("NOT_FOUND");
      if (groupId !== row.groupId) throw new AppError("CONFLICT");
      // One answer for a whole series: the key is the event, not the date.
      await repo.upsertAnswer(tx, row.id, userId, input.status, now);
      return viewOf(tx, visible, userId, row);
    },
    now,
  );
}
