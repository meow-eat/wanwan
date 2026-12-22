import type { PlanMode, PlanTaskMode } from "@/domain/enums";
import { addPlainDays, type PlainDate } from "@/domain/plain-date";

import type { PlanDetailView } from "../server/view";

/** The editor's copy of a plan, before it is saved. */

export interface TaskDraft {
  /** Stable for the drag list; a task not saved yet has no `id`. */
  key: string;
  id?: string;
  title: string;
  detail: string;
  mode: PlanTaskMode;
  weekdays: number[];
  dates: PlainDate[];
}

export interface PlanDraft {
  title: string;
  startDate: PlainDate;
  endDate: PlainDate;
  mode: PlanMode;
  dayWeekdays: number[];
  tasks: TaskDraft[];
}

export const everyWeekday = [1, 2, 3, 4, 5, 6, 7];
const workWeek = [1, 2, 3, 4, 5];
/** How long a new plan runs until the person says otherwise. */
const DEFAULT_DAYS = 28;

export function draftOf(plan: PlanDetailView | undefined, today: PlainDate): PlanDraft {
  if (!plan) {
    const endDate = addPlainDays(today, DEFAULT_DAYS - 1);
    const range = { startDate: today, endDate };
    return { title: "", ...range, mode: "same", dayWeekdays: everyWeekday, tasks: [] };
  }
  const { title, startDate, endDate, mode, dayWeekdays } = plan;
  const tasks = plan.tasks.map((task) => ({
    key: task.id,
    id: task.id,
    title: task.title,
    detail: task.detail ?? "",
    mode: task.mode,
    weekdays: task.weekdays ?? workWeek,
    dates: task.dates ?? [],
  }));
  return { title, startDate, endDate, mode, dayWeekdays, tasks };
}

export const blankTask = (key: string): TaskDraft => ({
  key,
  title: "",
  detail: "",
  mode: "weekdays",
  weekdays: workWeek,
  dates: [],
});

/** Only what the task's way of repeating uses is sent. */
export function taskPayload({ id, title, detail, mode, weekdays, dates }: TaskDraft) {
  return {
    id,
    title,
    detail: detail.trim() || null,
    mode,
    weekdays: mode === "weekdays" ? weekdays : null,
    dates: mode === "dates" ? dates : null,
  };
}

export const planPayload = (draft: PlanDraft) => ({
  ...draft,
  tasks: draft.tasks.map(taskPayload),
});
