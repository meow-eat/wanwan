import "server-only";

import type { Db } from "@/db/client";
import { assertUpdated } from "@/db/optimistic";
import { scoped } from "@/db/scope";
import { toEventTime } from "@/domain/event-time";
import { pollOptionsError } from "@/domain/poll";
import type { EventTime } from "@/domain/recurrence";
import { plainDateIn } from "@/domain/zoned-time";
import * as eventRepo from "@/features/events/server/repository";
import {
  assertCanEdit,
  assertCategoryFits,
  holdMember,
  loadVisible,
  requireWritableGroup,
  type Viewer,
} from "@/features/events/server/service";
import { toPollView } from "@/features/events/server/view";
import { AppError } from "@/lib/errors";

import type { CreatePollInput, UpdatePollInput } from "../schema";
import { insertOptions, type NewPollOption, selectGroupPolls, selectOptions } from "./repository";

function timesOf(input: CreatePollInput, tz: string) {
  return input.pollOptions.map((option) =>
    toEventTime({ ...option, endDate: option.endDate ?? option.startDate, tz }),
  );
}

const columnsOf = (time: EventTime): NewPollOption =>
  time.allDay
    ? { allDay: true, startDate: time.startDate, endDate: time.endDate }
    : { allDay: false, startsAt: time.startsAt, endsAt: time.endsAt, tz: time.tz };

/** The event and its dates are written together, so a vote with nothing to vote on cannot exist. */
export async function createPoll(db: Db, viewer: Viewer, input: CreatePollInput, now: Date) {
  const times = timesOf(input, input.tz ?? viewer.timezone);
  const problem = pollOptionsError(times, now, plainDateIn(now, viewer.timezone));
  if (problem) throw new AppError("VALIDATION", { fields: { pollOptions: problem } });
  return scoped(
    db,
    viewer.id,
    async (tx, visible) => {
      const group = await requireWritableGroup(tx, visible, viewer.id, input.groupId);
      if (group.kind !== "friends") {
        throw new AppError("VALIDATION", { fields: { groupId: "invalid" } });
      }
      await assertCategoryFits(tx, visible, viewer.id, input.categoryId, input.groupId);
      await holdMember(tx, input.groupId, viewer.id);
      const { title, groupId, categoryId, place, link, note } = input;
      const id = await eventRepo.insertEvent(tx, viewer.id, {
        ...{ title, groupId, categoryId, place, link, note },
        status: "polling",
        hidden: false,
      });
      await insertOptions(tx, id, times.map(columnsOf));
      const row = await loadVisible(tx, visible, viewer.id, id);
      return toPollView(row, await selectOptions(tx, id), viewer.id);
    },
    now,
  );
}

export async function updatePoll(
  db: Db,
  viewer: Viewer,
  id: string,
  input: UpdatePollInput,
  now: Date,
) {
  return scoped(
    db,
    viewer.id,
    async (tx, visible) => {
      const row = await loadVisible(tx, visible, viewer.id, id);
      assertCanEdit(row, viewer.id);
      // The date may have been picked since the form was opened.
      if (row.status !== "polling") throw new AppError("CONFLICT");
      await assertCategoryFits(tx, visible, viewer.id, input.categoryId, row.groupId);
      await holdMember(tx, row.groupId, row.ownerId);
      const { title, categoryId, place, link, note } = input;
      const values = { title, categoryId, place, link, note };
      assertUpdated(await eventRepo.updateEvent(tx, id, values, input.updatedAt, now));
      const saved = await loadVisible(tx, visible, viewer.id, id);
      return toPollView(saved, await selectOptions(tx, id), viewer.id);
    },
    now,
  );
}

/** For the group page. A person who cannot see the group gets an empty list. */
export async function listGroupPolls(db: Db, userId: string, groupId: string, now: Date) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const rows = await selectGroupPolls(tx, visible, groupId);
      return rows.map(({ createdBy, ...row }) => ({ ...row, byMe: createdBy === userId }));
    },
    now,
  );
}
