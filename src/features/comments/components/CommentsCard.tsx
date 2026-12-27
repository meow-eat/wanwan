"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { TextButton } from "@/components/ui/TextButton";
import { copy } from "@/copy";
import type { PlainDate } from "@/domain/plain-date";
import { errorMessage } from "@/lib/api-client";

import { type Thread, useThread } from "../hooks/use-thread";
import { useToday } from "../hooks/use-today";
import { CommentForm } from "./CommentForm";
import { CommentItem } from "./CommentItem";

const t = copy.comments;

type Props = {
  eventId: string;
  initial: Thread;
  viewerZone: string;
  /** From the server, so the first render writes the same times on both sides. */
  today: PlainDate;
};

export function CommentsCard({ eventId, initial, viewerZone, today: serverToday }: Props) {
  const { thread, busy, error, send, loadEarlier, remove } = useThread(eventId, initial);
  const today = useToday(viewerZone, serverToday);
  const [deleting, setDeleting] = useState<string>();
  const message = error?.code === "CONFLICT" ? t.moved : error && errorMessage(error);

  async function confirmDelete() {
    await remove(deleting!);
    setDeleting(undefined);
  }

  return (
    <Card className="flex flex-col gap-3 p-3.5">
      <h2 className="text-card font-heading">
        {thread.total ? t.titleWithCount(thread.total) : t.title}
      </h2>
      {thread.nextCursor && (
        <TextButton onClick={loadEarlier} aria-disabled={busy}>
          {t.earlier}
        </TextButton>
      )}
      {thread.total === 0 ? (
        <p className="text-body text-text-muted">{t.empty}</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {thread.comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              viewerZone={viewerZone}
              today={today}
              onDelete={comment.mine && !thread.closed ? () => setDeleting(comment.id) : undefined}
            />
          ))}
        </ul>
      )}
      {message && <Alert>{message}</Alert>}
      {thread.closed ? (
        <p className="text-meta text-text-muted">{t.closed}</p>
      ) : (
        <CommentForm busy={busy} error={error} onSend={send} />
      )}
      <ConfirmSheet
        open={deleting !== undefined}
        onClose={() => setDeleting(undefined)}
        onConfirm={confirmDelete}
        title={t.deleteTitle}
        body={t.deleteBody}
        confirmLabel={t.deleteConfirm}
        variant="dangerSolid"
        busy={busy}
      />
    </Card>
  );
}
