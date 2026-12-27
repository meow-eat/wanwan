import "server-only";

import { config } from "@/config";
import type { Db } from "@/db/client";
import { type Scope, scoped, type Tx } from "@/db/scope";
import { holdInGroup, loadVisible } from "@/features/events/server/service";
import { AppError } from "@/lib/errors";
import { isUuid } from "@/lib/uuid";

import type { CommentInput } from "../schema";
import * as repo from "./repository";

type EventRow = Awaited<ReturnType<typeof loadVisible>>;

/** Events shared into a group have a thread; personal and Hidden ones have no one to talk to. */
function hasThread(row: EventRow): row is EventRow & { groupId: string } {
  return row.groupId !== null && !row.hidden;
}

/** The event with its thread, or a 404: not visible and no thread look the same from outside. */
async function requireThread(tx: Tx, visible: Scope, userId: string, eventId: string) {
  const row = await loadVisible(tx, visible, userId, eventId);
  if (!hasThread(row)) throw new AppError("NOT_FOUND");
  return { eventId: row.id, groupId: row.groupId, closed: row.groupStatus === "archived" };
}

function toView({ userId: author, createdAt, ...row }: CommentRow, userId: string) {
  return { ...row, createdAt: createdAt.toISOString(), mine: author === userId };
}

type CommentRow = Awaited<ReturnType<typeof repo.selectPage>>[number];

/** The newest comments before the cursor, handed out oldest first as they are read on screen. */
async function pageOf(tx: Tx, thread: repo.Thread, userId: string, before?: string) {
  const { pageSize } = config.comment;
  const rows = await repo.selectPage(tx, thread, pageSize + 1, before);
  const page = rows.slice(0, pageSize);
  return {
    comments: page.map((row) => toView(row, userId)).reverse(),
    nextCursor: rows.length > pageSize ? page.at(-1)!.id : null,
    total: await repo.countComments(tx, thread),
  };
}

export type CommentPage = Awaited<ReturnType<typeof pageOf>>;
export type CommentView = CommentPage["comments"][number];

export async function listComments(
  db: Db,
  userId: string,
  eventId: string,
  now: Date,
  cursor?: string,
) {
  const before = cursor && isUuid(cursor) ? cursor : undefined;
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const thread = await requireThread(tx, visible, userId, eventId);
      const { groupId, closed } = thread;
      return { ...(await pageOf(tx, thread, userId, before)), groupId, closed };
    },
    now,
  );
}

/** What the event page shows: `null` for an event without a thread. */
export async function getThread(db: Db, userId: string, eventId: string, now: Date) {
  try {
    return await listComments(db, userId, eventId, now);
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") return null;
    throw error;
  }
}

export async function addComment(
  db: Db,
  userId: string,
  eventId: string,
  input: CommentInput,
  now: Date,
) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const thread = await requireThread(tx, visible, userId, eventId);
      if (thread.closed) throw new AppError("GROUP_ARCHIVED");
      // The group of the thread on their screen: the event may have moved since, or be moving now.
      const held = await holdInGroup(tx, visible, userId, thread.eventId, input.groupId);
      if (!hasThread(held)) throw new AppError("NOT_FOUND");
      await repo.insertComment(tx, {
        eventId: thread.eventId,
        groupId: input.groupId,
        userId,
        body: input.body,
        createdAt: now,
      });
      // The newest page, so what others wrote meanwhile comes along.
      return pageOf(tx, { ...thread, groupId: input.groupId }, userId);
    },
    now,
  );
}

export async function deleteComment(db: Db, userId: string, id: string, now: Date) {
  if (!isUuid(id)) throw new AppError("NOT_FOUND");
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const comment = await repo.selectComment(tx, id);
      if (!comment) throw new AppError("NOT_FOUND");
      const thread = await requireThread(tx, visible, userId, comment.eventId);
      // A comment from a group the event has since left is not there for anyone.
      if (comment.groupId !== thread.groupId) throw new AppError("NOT_FOUND");
      if (thread.closed) throw new AppError("GROUP_ARCHIVED");
      if (comment.userId !== userId) throw new AppError("NOT_OWNER");
      if (!(await repo.softDelete(tx, id, now))) throw new AppError("NOT_FOUND");
    },
    now,
  );
}
