import "server-only";

import { type CategoryColor, type GroupColor, groupColors } from "@/domain/enums";
import { ALL_DAY_ZONE, toEventTimeFields } from "@/domain/event-time";
import {
  buildRrule,
  type EventTime,
  type Occurrence,
  parseRrule,
  type Repeat,
} from "@/domain/recurrence";
import { plainDateIn, startOfDayIn } from "@/domain/zoned-time";
import type { PollOptionRow } from "@/features/poll/server/repository";

import type { EventRow } from "./repository";

/** The time of a stored event, in the form `src/domain` works with. */
type TimeColumns = Pick<
  EventRow,
  "allDay" | "startDate" | "endDate" | "startsAt" | "endsAt" | "tz"
>;

export function timeOfRow(row: TimeColumns): EventTime {
  if (row.allDay) return { allDay: true, startDate: row.startDate!, endDate: row.endDate! };
  return { allDay: false, startsAt: row.startsAt!, endsAt: row.endsAt!, tz: row.tz! };
}

/** `events.rrule` holds frequency and count; `rrule_until` holds the end day (decisions/012). */
export function repeatOfRow(row: Pick<EventRow, "rrule" | "rruleUntil" | "tz">): Repeat | null {
  const parsed = row.rrule ? parseRrule(row.rrule) : null;
  if (!parsed) return null;
  const { frequency, interval } = parsed;
  if (parsed.count !== null)
    return { frequency, interval, end: { kind: "count", count: parsed.count } };
  if (row.rruleUntil) {
    const date = plainDateIn(row.rruleUntil, row.tz ?? ALL_DAY_ZONE);
    return { frequency, interval, end: { kind: "until", date } };
  }
  return { frequency, interval, end: { kind: "never" } };
}

/** The columns for a repeat. The end is the first instant of its day, so it round-trips. */
export function repeatColumns(repeat: Repeat | null, tz: string | null) {
  if (!repeat) return { rrule: null, rruleUntil: null };
  return {
    rrule: buildRrule(repeat),
    rruleUntil:
      repeat.end.kind === "until" ? startOfDayIn(repeat.end.date, tz ?? ALL_DAY_ZONE) : null,
  };
}

const isoOrNull = (value: Date | null) => (value ? value.toISOString() : null);

type Category = { id: string; name: string; color: CategoryColor } | null;

/**
 * A personal category belongs to its owner, and row level security hides it from a duo partner,
 * so the join gives an id with no name or colour. Without both the event reads as having none.
 */
function categoryOf(row: EventRow): Category {
  if (!row.categoryId || row.categoryName === null || row.categoryColor === null) return null;
  return { id: row.categoryId, name: row.categoryName, color: row.categoryColor as CategoryColor };
}

/** The colour is stored as text; anything unknown falls back to the first, as the group list does. */
function groupColorOf(value: string | null): GroupColor {
  return groupColors.find((color) => color === value) ?? groupColors[0];
}

/** Moving or hiding shows or withholds what the creator wrote, so a new owner cannot do it. */
export function canMoveRow(row: EventRow, userId: string): boolean {
  return row.ownerId === userId && row.createdBy === userId;
}

/** Whether this person may edit or delete: the owner, or either person of a duo. */
export function canEditRow(row: EventRow, userId: string): boolean {
  if (row.groupStatus === "archived") return false;
  return row.ownerId === userId || row.groupKind === "duo";
}

/** What an event is, whether it has its time yet or not. */
function aboutOf(row: EventRow, userId: string) {
  return {
    id: row.id,
    title: row.title,
    ownerId: row.ownerId,
    creatorName: row.creatorName,
    byMe: row.createdBy === userId,
    isMine: row.ownerId === userId,
    group: row.groupId
      ? {
          id: row.groupId,
          name: row.groupName!,
          kind: row.groupKind!,
          color: groupColorOf(row.groupColor),
          archived: row.groupStatus === "archived",
        }
      : null,
    category: categoryOf(row),
    place: row.place,
    link: row.link,
    note: row.note,
    hidden: row.hidden,
    repeat: repeatOfRow(row),
    reminderMinutes: row.reminderMinutes,
    canEdit: canEditRow(row, userId),
    canMove: canMoveRow(row, userId),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** One event as the detail and edit pages need it. Times are in the event's own zone. */
export function toEventView(row: EventRow, userId: string) {
  const time = timeOfRow(row);
  return {
    ...aboutOf(row, userId),
    status: "scheduled" as const,
    allDay: row.allDay,
    ...toEventTimeFields(time),
    tz: row.tz,
    startsAt: isoOrNull(row.startsAt),
    endsAt: isoOrNull(row.endsAt),
  };
}

export type ScheduledEventView = ReturnType<typeof toEventView>;

/** An event still being voted on: the offered dates stand where its time will be. */
export function toPollView(row: EventRow, options: PollOptionRow[], userId: string) {
  return {
    ...aboutOf(row, userId),
    status: "polling" as const,
    options: options.map(toOptionView).sort(compareOptions),
  };
}

export type PollEventView = ReturnType<typeof toPollView>;
export type EventView = ScheduledEventView | PollEventView;

function toOptionView(option: PollOptionRow) {
  return {
    id: option.id,
    allDay: option.allDay,
    startDate: option.startDate ?? "",
    endDate: option.endDate ?? "",
    startsAt: isoOrNull(option.startsAt),
    endsAt: isoOrNull(option.endsAt),
    tz: option.tz,
  };
}

export type PollOptionView = ReturnType<typeof toOptionView>;

/** Soonest first. A whole day sorts before the times on it, as in the calendar. */
function compareOptions(a: PollOptionView, b: PollOptionView) {
  const key = (o: PollOptionView) =>
    o.allDay ? o.startDate : plainDateIn(new Date(o.startsAt!), o.tz!);
  return key(a).localeCompare(key(b)) || (a.startsAt ?? "").localeCompare(b.startsAt ?? "");
}

/** One occurrence of an event, for the calendar. It has no note or link: a list does not need them. */
export function toOccurrenceView(row: EventRow, occurrence: Occurrence, userId: string) {
  return {
    eventId: row.id,
    title: row.title,
    creatorName: row.creatorName,
    byMe: row.createdBy === userId,
    groupId: row.groupId,
    groupName: row.groupName,
    groupKind: row.groupKind,
    groupColor: row.groupId ? groupColorOf(row.groupColor) : null,
    category: categoryOf(row),
    isMine: row.ownerId === userId,
    hidden: row.hidden,
    repeats: row.rrule !== null,
    place: row.place,
    tz: row.tz,
    allDay: occurrence.allDay,
    startDate: occurrence.allDay ? occurrence.startDate : null,
    endDate: occurrence.allDay ? occurrence.endDate : null,
    startsAt: occurrence.allDay ? null : occurrence.startsAt.toISOString(),
    endsAt: occurrence.allDay ? null : occurrence.endsAt.toISOString(),
  };
}

export type OccurrenceView = ReturnType<typeof toOccurrenceView>;
