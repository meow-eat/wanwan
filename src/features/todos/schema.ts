import { z } from "zod";

import { config } from "@/config";
import { isPlainDate } from "@/domain/plain-date";
import { fitsIn } from "@/lib/char-count";

/** Error messages are keys of `copy.fieldErrors`. */
const title = z
  .string("required")
  .trim()
  .min(1, "required")
  .refine(fitsIn(config.todo.titleMax), "todoTitleLong");

const date = z
  .string("required")
  .refine(isPlainDate, "invalid")
  .refine(
    (value) => value >= config.todo.firstDate && value <= config.todo.lastDate,
    "dateOutOfRange",
  );

export const createTodoSchema = z.object({ title, date });

/** `done` ticks or unticks. Setting it, not toggling it, so a repeated request changes nothing. */
export const updateTodoSchema = z
  .object({ title: title.optional(), date: date.optional(), done: z.boolean("invalid").optional() })
  .refine(
    (value) => value.title !== undefined || value.date !== undefined || value.done !== undefined,
    "required",
  );

/**
 * The to-dos of one day, in the order the person wants: every id of that day, once. No upper bound:
 * carry-over can leave more than the daily limit on today, and the service checks the ids are
 * exactly that day's to-dos.
 */
export const reorderTodosSchema = z.object({
  date,
  ids: z
    .array(z.uuid("invalid"), "invalid")
    .refine((ids) => new Set(ids).size === ids.length, "invalid"),
});

export const listTodosSchema = z.object({ date });

export type CreateTodoInput = z.infer<typeof createTodoSchema>;
export type UpdateTodoInput = z.infer<typeof updateTodoSchema>;
export type ReorderTodosInput = z.infer<typeof reorderTodosSchema>;
