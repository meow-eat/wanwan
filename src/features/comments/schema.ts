import { z } from "zod";

import { config } from "@/config";
import { fitsIn } from "@/lib/char-count";

/** Error messages are keys of `copy.fieldErrors`. */
export const commentSchema = z.object({
  /** The group of the thread the words were typed under. */
  groupId: z.uuid("invalid"),
  body: z
    .string("required")
    .trim()
    .min(1, "required")
    .refine(fitsIn(config.comment.bodyMax), "commentLong"),
});

export type CommentInput = z.infer<typeof commentSchema>;
