import "server-only";

import { and, asc, eq, gt, gte, isNotNull, isNull, lt, lte, or, type SQL, sql } from "drizzle-orm";
import { unionAll } from "drizzle-orm/pg-core";

import { config } from "@/config";
import { isCurrent } from "@/db/optimistic";
import { categories, events, groupMembers, groups, users } from "@/db/schema";
import type { Scope, Tx } from "@/db/scope";
import type { PlainDate } from "@/domain/plain-date";

/** What a screen needs about an event, with the names of what it points to in the same row. */
const columns = {
  id: events.id,
  status: events.status,
  ownerId: events.ownerId,
  createdBy: events.createdBy,
  creatorName: users.nickname,
  groupId: events.groupId,
  groupName: groups.name,
  groupKind: groups.kind,
  groupStatus: groups.status,
  /** The colour this person gave the group. */
  groupColor: groupMembers.color,
  title: events.title,
  allDay: events.allDay,
  startDate: events.startDate,
  endDate: events.endDate,
  startsAt: events.startsAt,
  endsAt: events.endsAt,
  tz: events.tz,
  place: events.place,
  link: events.link,
  note: events.note,
  categoryId: events.categoryId,
  categoryName: categories.name,
  categoryColor: categories.color,
  hidden: events.hidden,
  rrule: events.rrule,
  rruleUntil: events.rruleUntil,
  reminderMinutes: events.reminderMinutes,
  updatedAt: events.updatedAt,
};

/** One read for the event and the names around it: no query per row. */
function selectWithNames(tx: Tx, userId: string) {
  return tx
    .select(columns)
    .from(events)
    .leftJoin(users, eq(users.id, events.createdBy))
    .leftJoin(groups, eq(groups.id, events.groupId))
    .leftJoin(
      groupMembers,
      and(eq(groupMembers.groupId, events.groupId), eq(groupMembers.userId, userId)),
    )
    .leftJoin(categories, eq(categories.id, events.categoryId));
}

const live = isNull(events.deletedAt);

export async function selectEvent(tx: Tx, visible: Scope, userId: string, id: string) {
  const [row] = await selectWithNames(tx, userId).where(
    and(eq(events.id, id), live, visible.events),
  );
  return row;
}

export type EventRow = NonNullable<Awaited<ReturnType<typeof selectEvent>>>;

/** Locks the event until commit; its group after any move that was running, or `null` if gone. */
export async function holdEvent(tx: Tx, eventId: string) {
  const { rows } = await tx.execute<{ group_id: string | null }>(
    sql`select app_hold_event(${eventId}::uuid) as group_id`,
  );
  return rows[0]?.group_id ?? null;
}

/** Where the window starts and ends as instants, and as days, in the viewer's zone. */
export interface Window {
  fromDay: PlainDate;
  toDay: PlainDate;
  fromInstant: Date;
  toInstant: Date;
  /** A repeat that ended before this cannot reach the window. */
  repeatEndedBefore: Date;
}

/**
 * Events that could have an occurrence in the window. A repeating event is picked by its start
 * and end only (the exact days are worked out in `src/domain`), so this stays a loose filter.
 */
export async function selectEventsInWindow(
  tx: Tx,
  visible: Scope,
  userId: string,
  window: Window,
  groupId?: string,
) {
  const startsBeforeEnd = or(
    and(eq(events.allDay, true), lte(events.startDate, window.toDay)),
    and(eq(events.allDay, false), lt(events.startsAt, window.toInstant)),
  );
  const single = and(
    isNull(events.rrule),
    or(
      and(
        eq(events.allDay, true),
        lte(events.startDate, window.toDay),
        gte(events.endDate, window.fromDay),
      ),
      and(
        eq(events.allDay, false),
        lt(events.startsAt, window.toInstant),
        or(gt(events.endsAt, window.fromInstant), gte(events.startsAt, window.fromInstant)),
      ),
    ),
  );
  const repeating = and(
    isNotNull(events.rrule),
    startsBeforeEnd,
    or(isNull(events.rruleUntil), gte(events.rruleUntil, window.repeatEndedBefore)),
  );
  const pick = (which: SQL | undefined) =>
    selectWithNames(tx, userId)
      .where(
        and(
          live,
          eq(events.status, "scheduled"),
          visible.events,
          // A deleted group's events stay readable in its archive, not on Today or the calendar.
          groupId
            ? eq(events.groupId, groupId)
            : or(isNull(events.groupId), eq(groups.status, "active")),
          which,
        ),
      )
      .orderBy(asc(events.startsAt), asc(events.startDate), asc(events.id))
      .limit(config.event.maxPerWindow);
  // Two limits, not one: a repeating event began long ago, so by start order alone old repeats
  // would fill the limit and push newer events out of the calendar without a word.
  return unionAll(pick(single), pick(repeating));
}

export type EventValues = Pick<
  typeof events.$inferInsert,
  | "groupId"
  | "title"
  | "allDay"
  | "startDate"
  | "endDate"
  | "startsAt"
  | "endsAt"
  | "tz"
  | "place"
  | "link"
  | "note"
  | "categoryId"
  | "hidden"
  | "rrule"
  | "rruleUntil"
  | "reminderMinutes"
  | "status"
>;

/** Locks the membership until commit; false if that person has left (decisions/020). */
export async function holdMembership(tx: Tx, groupId: string, userId: string) {
  const { rows } = await tx.execute<{ held: boolean }>(
    sql`select app_hold_membership(${groupId}::uuid, ${userId}::uuid) as held`,
  );
  return rows[0]?.held === true;
}

export async function insertEvent(tx: Tx, ownerId: string, values: EventValues) {
  const [row] = await tx
    .insert(events)
    .values({ ...values, ownerId })
    .returning({ id: events.id });
  if (!row) throw new Error("Event insert returned nothing");
  return row.id;
}

export function updateEvent(
  tx: Tx,
  id: string,
  values: Partial<EventValues>,
  expected: Date,
  now: Date,
) {
  return tx
    .update(events)
    .set({ ...values, updatedAt: now })
    .where(and(eq(events.id, id), live, isCurrent(events.updatedAt, expected)))
    .returning({ id: events.id });
}

/** The row stays (`deleted_at`); the purge job removes it later. */
export async function softDeleteEvent(tx: Tx, id: string, now: Date) {
  const rows = await tx
    .update(events)
    .set({ deletedAt: now, updatedAt: now })
    .where(and(eq(events.id, id), live))
    .returning({ id: events.id });
  return rows.length > 0;
}
