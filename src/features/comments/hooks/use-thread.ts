"use client";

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

/** The comments of one event as the card shows them, and the three calls that change them. */
export function useThread(eventId: string, groupId: string, initial: CommentPage) {
  const [thread, setThread] = useState<CommentPage>(initial);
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

  const send = (body: string) =>
    run(async () => {
      const result = await api<CommentPage>(apiRoutes.comments(eventId), "POST", { body, groupId });
      if (!result.ok) return result.error;
      setThread((shown) => withNewest(shown, result.data));
      return null;
    });

  const loadEarlier = () =>
    run(async () => {
      const url = apiRoutes.commentsBefore(eventId, thread.nextCursor!);
      const result = await getJson<CommentPage>(url);
      if (!result.ok) return result.error;
      const { comments, nextCursor, total } = result.data;
      setThread((shown) => ({ comments: [...comments, ...shown.comments], nextCursor, total }));
      return null;
    });

  const remove = (id: string) =>
    run(async () => {
      const result = await api(apiRoutes.comment(id), "DELETE");
      if (!result.ok) return result.error;
      setThread((shown) => ({
        ...shown,
        comments: shown.comments.filter((comment) => comment.id !== id),
        total: shown.total - 1,
      }));
      return null;
    });

  return { thread, busy, error, send, loadEarlier, remove };
}
