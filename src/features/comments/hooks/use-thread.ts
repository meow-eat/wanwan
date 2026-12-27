"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { api, type ApiError, getJson } from "@/lib/api-client";
import { apiRoutes } from "@/routes";

import type { CommentPage } from "../server/service";

/**
 * The newest page replaces the end of what is shown. Older pages already opened are kept only when
 * the two still touch, so a burst of new comments cannot leave a silent gap.
 */
export function withNewest(shown: CommentPage, newest: CommentPage): CommentPage {
  const ids = new Set(newest.comments.map((comment) => comment.id));
  if (!shown.comments.some((comment) => ids.has(comment.id))) return newest;
  const older = shown.comments.filter((comment) => comment.id < newest.comments[0]!.id);
  return {
    ...newest,
    comments: [...older, ...newest.comments],
    nextCursor: older.length ? shown.nextCursor : newest.nextCursor,
  };
}

/** A page of comments, the group it is the thread of, and whether that group is read-only. */
export type Thread = CommentPage & { groupId: string; closed: boolean };

/** The comments of one event as the card shows them, and the three calls that change them. */
export function useThread(eventId: string, initial: Thread) {
  const router = useRouter();
  const [thread, setThread] = useState<Thread>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function run(call: () => Promise<ApiError | null>) {
    if (busy) return false;
    setBusy(true);
    const failed = await call();
    setError(failed);
    setBusy(false);
    return !failed;
  }

  /**
   * What is shown no longer matches the server: take the newest thread whole. After a move that is
   * another group's, so the person is told before they write under it.
   */
  async function reload(): Promise<ApiError | null> {
    const result = await getJson<Thread>(apiRoutes.comments(eventId));
    if (!result.ok) return result.error;
    setThread(result.data);
    // The group named above the card, and its answers, come from the server.
    router.refresh();
    return result.data.groupId === thread.groupId ? null : { code: "CONFLICT" };
  }

  const send = (body: string) =>
    run(async () => {
      const { groupId } = thread;
      const result = await api<CommentPage>(apiRoutes.comments(eventId), "POST", { body, groupId });
      if (!result.ok) {
        return result.error.code === "CONFLICT" ? ((await reload()) ?? result.error) : result.error;
      }
      setThread((shown) => ({ ...shown, ...withNewest(shown, result.data) }));
      return null;
    });

  const loadEarlier = () =>
    run(async () => {
      const url = apiRoutes.commentsBefore(eventId, thread.nextCursor!);
      const result = await getJson<Thread>(url);
      if (!result.ok) return result.error;
      // An older page of another group must not be joined to this one.
      if (result.data.groupId !== thread.groupId) return reload();
      const { comments, nextCursor, total } = result.data;
      setThread((shown) => ({
        ...shown,
        comments: [...comments, ...shown.comments],
        nextCursor,
        total,
      }));
      return null;
    });

  const remove = (id: string) =>
    run(async () => {
      const result = await api(apiRoutes.comment(id), "DELETE");
      // Already gone, from another tab or with a move: show what is there now.
      if (!result.ok) return result.error.code === "NOT_FOUND" ? reload() : result.error;
      setThread((shown) => ({
        ...shown,
        comments: shown.comments.filter((comment) => comment.id !== id),
        total: shown.total - 1,
      }));
      return null;
    });

  return { thread, busy, error, send, loadEarlier, remove };
}
