import "server-only";

import { and, count, desc, eq, isNull } from "drizzle-orm";

import { config } from "@/config";
import { eventPollOptions, events, users } from "@/db/schema";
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

/** The votes of one group, newest first, with how many dates each offers. */
export function selectGroupPolls(tx: Tx, visible: Scope, groupId: string) {
  return tx
    .select({
      eventId: events.id,
      title: events.title,
      createdBy: events.createdBy,
      creatorName: users.nickname,
      options: count(eventPollOptions.id),
    })
    .from(events)
    .innerJoin(eventPollOptions, eq(eventPollOptions.eventId, events.id))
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
    .limit(config.event.maxPerWindow);
}
