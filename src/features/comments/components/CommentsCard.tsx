"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { TextButton } from "@/components/ui/TextButton";
import { copy } from "@/copy";
import type { PlainDate } from "@/domain/plain-date";
import { errorMessage } from "@/lib/api-client";

import { useThread } from "../hooks/use-thread";
import { useToday } from "../hooks/use-today";
import type { CommentPage } from "../server/service";
import { CommentForm } from "./CommentForm";
import { CommentItem } from "./CommentItem";

const t = copy.comments;

type Props = {
  eventId: string;
  initial: CommentPage & { groupId: string; closed: boolean };
  viewerZone: string;
  /** From the server, so the first render writes the same times on both sides. */
  today: PlainDate;
};

export function CommentsCard({ eventId, initial, viewerZone, today: serverToday }: Props) {
  const { thread, busy, error, send, loadEarlier, remove } = useThread(
    eventId,
    initial.groupId,
    initial,
  );
  const today = useToday(viewerZone, serverToday);
  const [deleting, setDeleting] = useState<string>();
  const message = error && errorMessage(error);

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
              onDelete={comment.mine && !initial.closed ? () => setDeleting(comment.id) : undefined}
            />
          ))}
        </ul>
      )}
      {message && <Alert>{message}</Alert>}
      {initial.closed ? (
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
