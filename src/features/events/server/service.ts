import "server-only";

import { config } from "@/config";
import type { Db } from "@/db/client";
import { assertUpdated } from "@/db/optimistic";
import { type Scope, scoped, type Tx } from "@/db/scope";
import { DAY_MS } from "@/domain/days";
import { occurrenceSpan } from "@/domain/event-days";
import { toEventTime } from "@/domain/event-time";
import { addPlainDays, daysBetween } from "@/domain/plain-date";
import { type EventTime, occurrencesInWindow } from "@/domain/recurrence";
import { plainDateIn, startOfDayIn } from "@/domain/zoned-time";
import { selectCategory } from "@/features/categories/server/repository";
import { selectGroup } from "@/features/groups/server/repository";
import { selectOptions } from "@/features/poll/server/repository";
import { AppError } from "@/lib/errors";
import { isUuid } from "@/lib/uuid";

import type { CreateEventInput, ListEventsInput, UpdateEventInput } from "../schema";
import * as repo from "./repository";
import {
  canEditRow,
  canMoveRow,
  repeatColumns,
  repeatOfRow,
  timeOfRow,
  toEventView,
  toOccurrenceView,
  toPollView,
} from "./view";

/** What the service needs to know about the person asking. */
export interface Viewer {
  id: string;
  timezone: string;
  hideByDefault: boolean;
}

type EventInput = CreateEventInput | UpdateEventInput;

/**
 * The group an event is shared into. A group the person cannot see is a 404 (so its existence is
 * not shown), and an archived group is read-only.
 */
export async function requireWritableGroup(
  tx: Tx,
  visible: Scope,
  userId: string,
  groupId: string,
) {
  const group = await selectGroup(tx, visible, userId, groupId);
  if (!group) throw new AppError("NOT_FOUND");
  if (group.status === "archived") throw new AppError("GROUP_ARCHIVED");
  return group;
}

/** A category belongs to where the event is shown: the group's, or the owner's own. */
export async function assertCategoryFits(
  tx: Tx,
  visible: Scope,
  userId: string,
  categoryId: string | null,
  groupId: string | null,
) {
  if (categoryId === null) return;
  const category = await selectCategory(tx, visible, userId, categoryId);
  if (!category || (category.groupId ?? null) !== groupId) {
    throw new AppError("VALIDATION", { fields: { categoryId: "invalid" } });
  }
}

/** An all-day event keeps dates and no zone; a timed one keeps instants and the zone they were typed in. */
function timeColumns(time: EventTime, tz: string) {
  if (time.allDay) {
    return {
      allDay: true,
      startDate: time.startDate,
      endDate: time.endDate,
      startsAt: null,
      endsAt: null,
      tz: null,
    };
  }
  return {
    allDay: false,
    startDate: null,
    endDate: null,
    startsAt: time.startsAt,
    endsAt: time.endsAt,
    tz,
  };
}

/** The columns for an event. Only these columns are written, so a client cannot set the rest. */
function valuesOf(input: EventInput, tz: string, hidden: boolean) {
  const endDate = input.endDate ?? input.startDate;
  const time = toEventTime({ ...input, endDate, tz });
  return {
    groupId: input.groupId,
    title: input.title,
    ...timeColumns(time, tz),
    place: input.place,
    link: input.link,
    note: input.note,
    categoryId: input.categoryId,
    hidden,
    reminderMinutes: input.reminderMinutes,
    ...repeatColumns(input.repeat, time.allDay ? null : tz),
  };
}

export async function createEvent(db: Db, viewer: Viewer, input: CreateEventInput, now: Date) {
  return scoped(
    db,
    viewer.id,
    async (tx, visible) => {
      if (input.groupId) await requireWritableGroup(tx, visible, viewer.id, input.groupId);
      await assertCategoryFits(tx, visible, viewer.id, input.categoryId, input.groupId);
      const hidden = input.hidden ?? viewer.hideByDefault;
      const values = valuesOf(input, input.tz ?? viewer.timezone, hidden);
      await holdMember(tx, values.groupId ?? null, viewer.id);
      const id = await repo.insertEvent(tx, viewer.id, values);
      const row = await repo.selectEvent(tx, visible, viewer.id, id);
      return toEventView(row!, viewer.id);
    },
    now,
  );
}

/**
 * Before any write to a group event, and before the event row is touched: a leave running at the
 * same time then waits for us, or we wait for it and find the person gone.
 */
export async function holdMember(tx: Tx, groupId: string | null, userId: string) {
  if (groupId && !(await repo.holdMembership(tx, groupId, userId))) {
    throw new AppError("NOT_FOUND");
  }
}

/** Finds an event the person can see. Anyone else gets a 404, whether it exists or not. */
export async function loadVisible(tx: Tx, visible: Scope, userId: string, id: string) {
  if (!isUuid(id)) throw new AppError("NOT_FOUND");
  const row = await repo.selectEvent(tx, visible, userId, id);
  if (!row) throw new AppError("NOT_FOUND");
  return row;
}

/**
 * For a write that was meant for the group the person saw the event in (an answer, a comment).
 * Locks the membership and then the event, and reads it again, so a leave, a group delete, a move
 * or a hide that was running has been seen: gone or hidden from this person is a 404, another
 * group a conflict.
 */
export async function holdInGroup(
  tx: Tx,
  visible: Scope,
  userId: string,
  eventId: string,
  groupId: string,
) {
  // Group before event: the order a leave locks in (decisions/020).
  await holdMember(tx, groupId, userId);
  if (!(await repo.holdEvent(tx, eventId))) throw new AppError("NOT_FOUND");
  const held = await loadVisible(tx, visible, userId, eventId);
  if (held.groupId !== groupId) throw new AppError("CONFLICT");
  return held;
}

/** The owner edits; in a duo either person does; an archived group is read-only. */
export function assertCanEdit(row: repo.EventRow, userId: string) {
  if (row.groupStatus === "archived") throw new AppError("GROUP_ARCHIVED");
  if (!canEditRow(row, userId)) throw new AppError("NOT_OWNER");
}

/** A vote has no time yet, so the whole-form edit would give it one and end the vote. */
function assertHasTime(row: repo.EventRow) {
  if (row.status === "polling") throw new AppError("CONFLICT");
}

export async function getEvent(db: Db, viewer: Viewer, id: string, now: Date) {
  return scoped(
    db,
    viewer.id,
    async (tx, visible) => {
      const row = await loadVisible(tx, visible, viewer.id, id);
      if (row.status !== "polling") return toEventView(row, viewer.id);
      return toPollView(row, await selectOptions(tx, id), viewer.id);
    },
    now,
  );
}

export async function updateEvent(
  db: Db,
  viewer: Viewer,
  id: string,
  input: UpdateEventInput,
  now: Date,
) {
  return scoped(
    db,
    viewer.id,
    async (tx, visible) => {
      const row = await loadVisible(tx, visible, viewer.id, id);
      assertCanEdit(row, viewer.id);
      assertHasTime(row);
      const hidden = input.hidden ?? row.hidden;
      // Also checked in the database.
      if (!canMoveRow(row, viewer.id) && (input.groupId !== row.groupId || hidden !== row.hidden)) {
        throw new AppError("NOT_OWNER");
      }
      if (input.groupId && input.groupId !== row.groupId) {
        await requireWritableGroup(tx, visible, viewer.id, input.groupId);
      }
      await assertCategoryFits(tx, visible, viewer.id, input.categoryId, input.groupId);
      const values = valuesOf(input, input.tz ?? row.tz ?? viewer.timezone, hidden);
      await holdMember(tx, row.groupId, row.ownerId);
      // A move also needs the group it goes to, which the person may be leaving right now.
      if (input.groupId !== row.groupId) await holdMember(tx, input.groupId, row.ownerId);
      assertUpdated(await repo.updateEvent(tx, id, values, input.updatedAt, now));
      return toEventView((await repo.selectEvent(tx, visible, viewer.id, id))!, viewer.id);
    },
    now,
  );
}

export async function deleteEvent(db: Db, userId: string, id: string, now: Date) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const row = await loadVisible(tx, visible, userId, id);
      assertCanEdit(row, userId);
      await holdMember(tx, row.groupId, row.ownerId);
      if (!(await repo.softDeleteEvent(tx, id, now))) throw new AppError("NOT_FOUND");
    },
    now,
  );
}

/** A request for a long window would make every repeating event expand for as long. */
function assertWindowIsShort({ from, to }: ListEventsInput) {
  if (daysBetween(from, to) >= config.event.maxWindowDays) {
    throw new AppError("VALIDATION", { fields: { to: "invalid" } });
  }
}

/**
 * Every occurrence in the window, as the viewer sees the days. All-day comes first within a day.
 * Takes the open transaction so Today can read events in the same one as its to-dos.
 */
export async function occurrencesFor(
  tx: Tx,
  visible: Scope,
  viewer: Viewer,
  input: ListEventsInput,
) {
  assertWindowIsShort(input);
  const timeZone = viewer.timezone;
  const window = {
    fromDay: input.from,
    toDay: input.to,
    fromInstant: startOfDayIn(input.from, timeZone),
    toInstant: startOfDayIn(addPlainDays(input.to, 1), timeZone),
    // The end day of a repeat is stored as the first instant of that day, so one day of slack.
    repeatEndedBefore: new Date(startOfDayIn(input.from, timeZone).getTime() - 2 * DAY_MS),
  };
  const rows = await repo.selectEventsInWindow(tx, visible, viewer.id, window, input.groupId);
  const days = { from: input.from, to: input.to, timeZone };
  return rows
    .flatMap((row) =>
      occurrencesInWindow(timeOfRow(row), repeatOfRow(row), days).map((occurrence) => ({
        first: occurrenceSpan(occurrence, timeZone).first,
        view: toOccurrenceView(row, occurrence, viewer.id),
      })),
    )
    .sort(
      (a, b) =>
        a.first.localeCompare(b.first) ||
        Number(b.view.allDay) - Number(a.view.allDay) ||
        (a.view.startsAt ?? "").localeCompare(b.view.startsAt ?? "") ||
        a.view.title.localeCompare(b.view.title),
    )
    .map(({ view }) => view);
}

export async function listEvents(db: Db, viewer: Viewer, input: ListEventsInput, now: Date) {
  return scoped(db, viewer.id, (tx, visible) => occurrencesFor(tx, visible, viewer, input), now);
}

/**
 * The group's events from today on, for its page. One request reads one window, so it reaches as
 * far as the longest window.
 */
export async function listComingGroupEvents(db: Db, viewer: Viewer, groupId: string, now: Date) {
  const from = plainDateIn(now, viewer.timezone);
  const to = addPlainDays(from, config.event.maxWindowDays - 1);
  return listEvents(db, viewer, { from, to, groupId }, now);
}
