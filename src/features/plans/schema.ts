import { z } from "zod";

import { config } from "@/config";
import { planModes, planStatuses, planTaskModes } from "@/domain/enums";
import { isPlainDate } from "@/domain/plain-date";
import { fitsIn } from "@/lib/char-count";

/** Error messages are keys of `copy.fieldErrors`. */
const text = (max: number, tooLong: string) =>
  z.string("required").trim().min(1, "required").refine(fitsIn(max), tooLong);

const todoTitle = text(config.todo.titleMax, "todoTitleLong");

const date = z
  .string("required")
  .refine(isPlainDate, "invalid")
  .refine(
    (value) => value >= config.todo.firstDate && value <= config.todo.lastDate,
    "dateOutOfRange",
  );

const weekdays = z
  .array(z.int("invalid").min(1, "invalid").max(7, "invalid"), "invalid")
  .min(1, "required")
  .refine((days) => new Set(days).size === days.length, "invalid");

const detail = z
  .string("invalid")
  .trim()
  .refine(fitsIn(config.todo.titleMax), "planDetailLong")
  .transform((value) => value || null)
  .nullable();

const task = z
  .object({
    /** Set for a task the plan already has; a new one has none. */
    id: z.uuid("invalid").optional(),
    title: todoTitle,
    detail: detail.default(null),
    mode: z.enum(planTaskModes, "invalid"),
    weekdays: weekdays.nullable().default(null),
    dates: z
      .array(date, "invalid")
      .min(1, "required")
      .max(config.plan.maxDays, "invalid")
      .nullable()
      .default(null),
  })
  .refine(
    (value) =>
      (value.mode !== "weekdays" || value.weekdays !== null) &&
      (value.mode !== "dates" || value.dates !== null),
    "required",
  );

const fields = {
  title: text(config.plan.titleMax, "planTitleLong"),
  startDate: date,
  endDate: date,
  mode: z.enum(planModes, "invalid"),
  dayWeekdays: weekdays,
  tasks: z
    .array(task, "invalid")
    .max(config.plan.maxTasks, "planTooManyTasks")
    .refine((tasks) => {
      const ids = tasks.flatMap((t) => (t.id ? [t.id] : []));
      return new Set(ids).size === ids.length;
    }, "invalid"),
  days: z
    .array(z.object({ date, title: todoTitle }), "invalid")
    .max(config.plan.maxDays, "invalid")
    .refine((days) => new Set(days.map((d) => d.date)).size === days.length, "invalid"),
};

export const createPlanSchema = z.object({
  ...fields,
  mode: fields.mode.default("same"),
  dayWeekdays: fields.dayWeekdays.default([1, 2, 3, 4, 5, 6, 7]),
  tasks: fields.tasks.default([]),
  days: fields.days.default([]),
});

/** Only what is sent changes; `tasks` and `days` replace the whole list. */
export const updatePlanSchema = z.object({
  ...z.object(fields).partial().shape,
  status: z.literal("archived", "invalid").optional(),
  updatedAt: z.iso.datetime("required"),
});

export const listPlansSchema = z.object({
  status: z.enum(planStatuses, "invalid").default("active"),
  cursor: z.uuid("invalid").optional(),
});

export const deletePlanSchema = z.object({ keepTodos: z.enum(["true", "false"], "required") });

export type CreatePlanInput = z.infer<typeof createPlanSchema>;
export type UpdatePlanInput = z.infer<typeof updatePlanSchema>;
export type ListPlansInput = z.infer<typeof listPlansSchema>;
export type PlanTaskInput = z.infer<typeof task>;
