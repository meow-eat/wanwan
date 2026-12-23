import "server-only";

import { and, asc, eq, isNull, or, sql } from "drizzle-orm";

import { eventRsvps, groupMembers, users } from "@/db/schema";
import type { Scope, Tx } from "@/db/scope";
import type { RsvpStatus } from "@/domain/enums";

/**
 * Everyone in the group now (or when it was deleted) with their answer, in one query. An answer of
 * someone who left has no member row to join, so it is not counted.
 */
export function selectAnswers(tx: Tx, visible: Scope, groupId: string, eventId: string) {
  return tx
    .select({
      userId: groupMembers.userId,
      nickname: users.nickname,
      avatarPath: users.avatarPath,
      answer: eventRsvps.status,
    })
    .from(groupMembers)
    .innerJoin(users, eq(users.id, groupMembers.userId))
    .leftJoin(
      eventRsvps,
      and(eq(eventRsvps.userId, groupMembers.userId), eq(eventRsvps.eventId, eventId)),
    )
    .where(
      and(
        eq(groupMembers.groupId, groupId),
        or(isNull(groupMembers.leftAt), eq(groupMembers.leftWithGroup, true)),
        visible.groupMembers,
      ),
    )
    .orderBy(asc(groupMembers.joinedAt), asc(groupMembers.userId));
}

/** Locks the event until commit; its group after any move that was running, or `null` if gone. */
export async function holdEvent(tx: Tx, eventId: string) {
  const { rows } = await tx.execute<{ group_id: string | null }>(
    sql`select app_hold_event(${eventId}::uuid) as group_id`,
  );
  return rows[0]?.group_id ?? null;
}

export async function upsertAnswer(
  tx: Tx,
  eventId: string,
  userId: string,
  status: RsvpStatus,
  now: Date,
) {
  await tx
    .insert(eventRsvps)
    .values({ eventId, userId, status, updatedAt: now })
    .onConflictDoUpdate({
      target: [eventRsvps.eventId, eventRsvps.userId],
      set: { status: sql`excluded.status`, updatedAt: now },
    });
}
