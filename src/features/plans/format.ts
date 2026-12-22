import { copy } from "@/copy";
import type { PlanMode, PlanTaskMode } from "@/domain/enums";
import type { PlainDate } from "@/domain/plain-date";
import { planDayDates, taskDates } from "@/domain/plan-apply";
import { formatPlainDay } from "@/features/events/format";
import { formatPlainMonthDay } from "@/lib/format-plain-date";

/** How the plan screens word dates and weekdays, and the to-do count they show while editing. */

const t = () => copy.plans;

export const rangeText = (startDate: PlainDate, endDate: PlainDate) =>
  `${formatPlainMonthDay(startDate)} – ${formatPlainMonthDay(endDate)}`;

/** "Daily", "Mon–Fri" for a run of three or more, else "Mon, Wed, Sat". */
export function weekdaysText(days: readonly number[]): string {
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.length === 7) return t().daily;
  const names = sorted.map((day) => t().weekdayShort[day - 1]);
  const run = sorted.every((day, i) => i === 0 || day === sorted[i - 1]! + 1);
  return run && sorted.length > 2 ? `${names[0]}–${names.at(-1)}` : names.join(", ");
}

export interface TaskShape {
  mode: PlanTaskMode;
  weekdays: readonly number[] | null;
  dates: readonly PlainDate[] | null;
}

export function taskRepeatText(task: TaskShape): string {
  if (task.mode === "daily") return t().everyDay;
  if (task.mode === "weekdays") return weekdaysText(task.weekdays ?? []);
  const dates = [...(task.dates ?? [])].sort();
  return dates.map((date) => formatPlainMonthDay(date)).join(", ");
}

/** The days a plan covers in a few words: its own weekdays, or those of its tasks together. */
export function planDaysText(plan: { mode: PlanMode; dayWeekdays: number[]; tasks: TaskShape[] }) {
  if (plan.mode === "day_by_day") return weekdaysText(plan.dayWeekdays);
  if (plan.tasks.length === 0 || plan.tasks.some((task) => task.mode === "daily")) return t().daily;
  const days = new Set(plan.tasks.flatMap((task) => task.weekdays ?? []));
  return days.size ? weekdaysText([...days]) : t().dates;
}

export const dayText = (date: PlainDate, today: PlainDate) => formatPlainDay(date, today);

export const percentOf = ({ done, total }: { done: number; total: number }) =>
  total > 0 ? Math.round((done / total) * 100) : 0;

/** How many to-dos the whole plan would make, for the line under the dates. */
export function estimateTodos(plan: {
  startDate: PlainDate;
  endDate: PlainDate;
  mode: PlanMode;
  dayWeekdays: number[];
  tasks: TaskShape[];
  filledDays: PlainDate[];
}): number {
  if (plan.endDate < plan.startDate) return 0;
  const range = { startDate: plan.startDate, endDate: plan.endDate };
  const fromTasks = plan.tasks.reduce(
    (sum, task) => sum + taskDates({ id: "", title: "", detail: null, ...task }, range).length,
    0,
  );
  if (plan.mode !== "day_by_day") return fromTasks;
  const filled = new Set(plan.filledDays);
  return fromTasks + planDayDates(range, plan.dayWeekdays).filter((d) => filled.has(d)).length;
}

/** How many days of the range have something to do, applied or not. */
export function plannedDayCount(plan: {
  startDate: PlainDate;
  endDate: PlainDate;
  mode: PlanMode;
  dayWeekdays: number[];
  tasks: TaskShape[];
  days: { date: PlainDate }[];
}): number {
  const range = { startDate: plan.startDate, endDate: plan.endDate };
  const dates = new Set(
    plan.tasks.flatMap((task) => taskDates({ id: "", title: "", detail: null, ...task }, range)),
  );
  if (plan.mode === "day_by_day") {
    const written = new Set(plan.days.map((day) => day.date));
    for (const date of planDayDates(range, plan.dayWeekdays)) {
      if (written.has(date)) dates.add(date);
    }
  }
  return dates.size;
}
