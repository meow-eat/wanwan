import { copy } from "@/copy";
import type { PlainDate } from "@/domain/plain-date";
import { planDayDates } from "@/domain/plan-apply";

import type { PlanDetailView } from "../server/view";

/** Which days the detail page lists, and what each says. */

const SHOWN = 3;

export interface DayLine {
  date: PlainDate;
  text: string;
}

function titlesByDay(plan: PlanDetailView) {
  const byDate = new Map<PlainDate, string[]>();
  // A day's own text leads; the tasks follow it.
  const dayFirst = [...plan.todos].sort(
    (a, b) => Number(a.source !== "day") - Number(b.source !== "day"),
  );
  for (const todo of dayFirst)
    byDate.set(todo.date, [...(byDate.get(todo.date) ?? []), todo.title]);
  return byDate;
}

export const todayTitles = (plan: PlanDetailView) => titlesByDay(plan).get(plan.today) ?? [];

/** The next days, including ones of a day-by-day plan that have no text yet. */
export function comingUp(plan: PlanDetailView): DayLine[] {
  const byDate = titlesByDay(plan);
  const planned = plan.mode === "day_by_day" ? planDayDates(plan, plan.dayWeekdays) : [];
  const dates = [...new Set([...byDate.keys(), ...planned])].filter((d) => d > plan.today).sort();
  return dates.slice(0, SHOWN).map((date) => ({
    date,
    text: byDate.get(date)?.join(", ") ?? copy.plans.notPlanned,
  }));
}

export function lastDays(plan: PlanDetailView): DayLine[] {
  const byDate = titlesByDay(plan);
  return [...byDate.keys()]
    .sort()
    .slice(-SHOWN)
    .map((date) => ({ date, text: byDate.get(date)!.join(", ") }));
}

export const nextDays = (plan: PlanDetailView): DayLine[] =>
  plan.next.map(({ date, items }) => ({
    date,
    text: items
      .filter((item) => !item.removed)
      .map((item) => item.title)
      .join(", "),
  }));
