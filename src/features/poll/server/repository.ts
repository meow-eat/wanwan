import "server-only";

import { and, count, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";

import { config } from "@/config";
import {
  eventPollOptions,
  eventPollVoters,
  eventPollVotes,
  events,
  groupMembers,
  users,
} from "@/db/schema";
import type { Scope, Tx } from "@/db/scope";

export type NewPollOption = Omit<typeof eventPollOptions.$inferInsert, "id" | "eventId" | "picked">;

export function insertOptions(tx: Tx, eventId: string, options: NewPollOption[]) {
  return tx.insert(eventPollOptions).values(options.map((option) => ({ ...option, eventId })));
}

/** The caller has already checked that the person sees the event. */
export function selectOptions(tx: Tx, eventId: string) {
  return tx.select().from(eventPollOptions).where(eq(eventPollOptions.eventId, eventId));
}

export type PollOptionRow = Awaited<ReturnType<typeof selectOptions>>[number];

/** The caller has already checked that the person sees the event. */
export function selectVotes(tx: Tx, eventId: string) {
  return tx
    .select({ optionId: eventPollVotes.optionId, userId: eventPollVotes.userId })
    .from(eventPollVotes)
    .innerJoin(eventPollOptions, eq(eventPollOptions.id, eventPollVotes.optionId))
    .where(eq(eventPollOptions.eventId, eventId));
}

export function selectVoters(tx: Tx, eventId: string) {
  return tx
    .select({ userId: eventPollVoters.userId })
    .from(eventPollVoters)
    .where(eq(eventPollVoters.eventId, eventId));
}

/** Replaces this person's ticks on the given dates; ticks on any other date stay. */
export async function replaceVotes(
  tx: Tx,
  eventId: string,
  userId: string,
  open: string[],
  ticked: string[],
) {
  if (open.length > 0) {
    await tx
      .delete(eventPollVotes)
      .where(and(eq(eventPollVotes.userId, userId), inArray(eventPollVotes.optionId, open)));
  }
  if (ticked.length > 0) {
    await tx
      .insert(eventPollVotes)
      .values(ticked.map((optionId) => ({ optionId, userId })))
      .onConflictDoNothing();
  }
  await tx.insert(eventPollVoters).values({ eventId, userId }).onConflictDoNothing();
}

/** Times only, for the members of the voting group (docs/decisions/023). */
export async function selectBusyTimes(tx: Tx, eventId: string) {
  const { rows } = await tx.execute<{
    user_id: string;
    timezone: string;
    all_day: boolean;
    start_date: string | null;
    end_date: string | null;
    starts_at: string | null;
    ends_at: string | null;
    tz: string | null;
    rrule: string | null;
    rrule_until: string | null;
  }>(sql`select * from app_poll_busy(${eventId}::uuid)`);
  return rows;
}

export type BusyRow = Awaited<ReturnType<typeof selectBusyTimes>>[number];

export async function markPicked(tx: Tx, optionId: string) {
  await tx.update(eventPollOptions).set({ picked: true }).where(eq(eventPollOptions.id, optionId));
}

/** Gives a running vote its time. Nothing comes back if it was closed or deleted meanwhile. */
export function closePoll(
  tx: Tx,
  eventId: string,
  time: Partial<typeof events.$inferInsert>,
  now: Date,
) {
  return tx
    .update(events)
    .set({ ...time, status: "scheduled", updatedAt: now })
    .where(and(eq(events.id, eventId), eq(events.status, "polling"), isNull(events.deletedAt)))
    .returning({ id: events.id });
}

/** The votes of one group, newest first, with how many of its members have voted. */
export function selectGroupPolls(tx: Tx, visible: Scope, groupId: string) {
  return (
    tx
      .select({
        eventId: events.id,
        title: events.title,
        createdBy: events.createdBy,
        creatorName: users.nickname,
        voted: count(eventPollVoters.userId),
        members: count(groupMembers.userId),
      })
      .from(events)
      // One row per member, so both counts come from the same query.
      .innerJoin(
        groupMembers,
        and(
          eq(groupMembers.groupId, events.groupId),
          // A deleted group keeps who was in it.
          or(isNull(groupMembers.leftAt), eq(groupMembers.leftWithGroup, true)),
        ),
      )
      .leftJoin(
        eventPollVoters,
        and(
          eq(eventPollVoters.eventId, events.id),
          eq(eventPollVoters.userId, groupMembers.userId),
        ),
      )
      .leftJoin(users, eq(users.id, events.createdBy))
      .where(
        and(
          eq(events.groupId, groupId),
          eq(events.status, "polling"),
          isNull(events.deletedAt),
          visible.events,
        ),
      )
      .groupBy(events.id, users.id)
      .orderBy(desc(events.createdAt), desc(events.id))
      .limit(config.event.maxPerWindow)
  );
}
