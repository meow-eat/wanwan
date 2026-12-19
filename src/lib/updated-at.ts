import { z } from "zod";

/**
 * The `updated_at` a client read, sent back with an edit so the server can refuse a stale one.
 * Error messages are keys of `copy.fieldErrors`.
 */
export const updatedAtField = z.iso
  .datetime({ error: (issue) => (issue.input === undefined ? "required" : "invalid") })
  .transform((value) => new Date(value));
