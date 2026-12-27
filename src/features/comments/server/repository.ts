import "server-only";

import { and, count, desc, eq, isNull, lt } from "drizzle-orm";

import { eventComments, users } from "@/db/schema";
import type { Tx } from "@/db/scope";

/** The event and the group it is in now. Callers check the person may see that event first. */
export interface Thread {
  eventId: string;
  groupId: string;
}

const inThread = ({ eventId, groupId }: Thread) =>
  and(
    eq(eventComments.eventId, eventId),
    eq(eventComments.groupId, groupId),
    isNull(eventComments.deletedAt),
  );

const columns = {
  id: eventComments.id,
  userId: eventComments.userId,
  nickname: users.nickname,
  body: eventComments.body,
  createdAt: eventComments.createdAt,
};

/** Newest first; ids are time-ordered, so the oldest id of a page is the cursor to the next. */
export function selectPage(tx: Tx, thread: Thread, limit: number, before?: string) {
  return tx
    .select(columns)
    .from(eventComments)
    .innerJoin(users, eq(users.id, eventComments.userId))
    .where(and(inThread(thread), before ? lt(eventComments.id, before) : undefined))
    .orderBy(desc(eventComments.id))
    .limit(limit);
}

export async function countComments(tx: Tx, thread: Thread) {
  const [row] = await tx.select({ total: count() }).from(eventComments).where(inThread(thread));
  return row!.total;
}

export async function insertComment(
  tx: Tx,
  values: Thread & { userId: string; body: string; createdAt: Date },
) {
  const [row] = await tx.insert(eventComments).values(values).returning({ id: eventComments.id });
  return row!.id;
}

export async function selectComment(tx: Tx, id: string) {
  const [row] = await tx
    .select({
      eventId: eventComments.eventId,
      groupId: eventComments.groupId,
      userId: eventComments.userId,
    })
    .from(eventComments)
    .where(and(eq(eventComments.id, id), isNull(eventComments.deletedAt)));
  return row;
}

export async function softDelete(tx: Tx, id: string, now: Date) {
  const rows = await tx
    .update(eventComments)
    .set({ deletedAt: now })
    .where(and(eq(eventComments.id, id), isNull(eventComments.deletedAt)))
    .returning({ id: eventComments.id });
  return rows.length > 0;
}
