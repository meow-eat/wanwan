import { Trash2 } from "lucide-react";

import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";
import type { PlainDate } from "@/domain/plain-date";

import { formatCommentTime } from "../format";
import type { CommentView } from "../server/service";

type Props = {
  comment: CommentView;
  viewerZone: string;
  today: PlainDate;
  /** Only for your own comment in a group that still takes changes. */
  onDelete?: () => void;
};

export function CommentItem({ comment, viewerZone, today, onDelete }: Props) {
  return (
    <li className="flex items-start gap-2">
      <div className="text-body min-w-0 flex-1 break-words">
        <b>{comment.nickname}</b>{" "}
        <time dateTime={comment.createdAt} className="text-meta text-text-muted">
          {formatCommentTime(comment.createdAt, viewerZone, today)}
        </time>
        <p className="whitespace-pre-wrap">{comment.body}</p>
      </div>
      {onDelete && (
        <button
          type="button"
          aria-label={copy.comments.delete}
          onClick={onDelete}
          className="text-text-muted size-touch flex flex-none items-center justify-center"
        >
          <Trash2 size={iconSize.sm} aria-hidden />
        </button>
      )}
    </li>
  );
}
