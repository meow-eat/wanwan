"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";

import { iconSize } from "@/components/ui/icon-size";
import { IconButton } from "@/components/ui/IconButton";
import { Textarea } from "@/components/ui/Input";
import { copy } from "@/copy";
import { type ApiError, fieldMessage } from "@/lib/api-client";

const t = copy.comments;

type Props = {
  busy: boolean;
  error: ApiError | null;
  onSend: (body: string) => Promise<boolean>;
};

export function CommentForm({ busy, error, onSend }: Props) {
  const [body, setBody] = useState("");
  const problem = fieldMessage(error, "body");
  const empty = body.trim() === "";

  async function submit() {
    if (empty || busy) return;
    // Text typed while the call runs is kept.
    if (await onSend(body)) setBody((now) => (now === body ? "" : now));
  }

  return (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="flex items-end gap-2">
        <Textarea
          rows={1}
          aria-label={t.placeholder}
          aria-invalid={!!problem}
          aria-describedby={problem ? "comment-problem" : undefined}
          placeholder={t.placeholder}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          className="field-sizing-content max-h-40 min-w-0 flex-1 resize-none"
        />
        <IconButton
          type="submit"
          variant="primary"
          label={t.send}
          // Not `disabled` while sending: that would drop keyboard focus.
          aria-disabled={empty || busy}
        >
          <ArrowRight size={iconSize.md} aria-hidden />
        </IconButton>
      </div>
      {problem && (
        <p id="comment-problem" role="alert" className="text-meta text-danger font-bold">
          {problem}
        </p>
      )}
    </form>
  );
}
