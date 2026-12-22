import "server-only";

import type { PlainDate } from "@/domain/plain-date";
import { type PlanChanges, type PlanTodo, summarizePlanChanges } from "@/domain/plan-apply";

import type { LoadedPlan, PlanRow } from "./load";

/** The screens show the first days only. */
const PREVIEW_DAYS = 3;

/** What Apply would add and remove, day by day, for the preview screens. */
export function previewOf({ create, remove }: PlanChanges, existing: readonly PlanTodo[]) {
  const removed = new Set(remove);
  const byDate = new Map<PlainDate, { title: string; removed: boolean }[]>();
  const add = (date: PlainDate, title: string, isRemoved: boolean) =>
    byDate.set(date, [...(byDate.get(date) ?? []), { title, removed: isRemoved }]);
  for (const { date, title } of create) add(date, title, false);
  for (const { id, date, title } of existing) if (removed.has(id)) add(date, title, true);
  const firstDays = [...byDate.keys()]
    .sort()
    .slice(0, PREVIEW_DAYS)
    .map((date) => ({ date, items: byDate.get(date)! }));
  return { days: new Set(create.map((c) => c.date)).size, firstDays };
}

function planFields(plan: PlanRow) {
  const { id, title, startDate, endDate, mode, dayWeekdays, status } = plan;
  return {
    id,
    title,
    startDate,
    endDate,
    mode,
    dayWeekdays,
    status,
    updatedAt: plan.updatedAt.toISOString(),
  };
}

const hasChanges = ({ plan, changes }: LoadedPlan) =>
  plan.status === "active" && Object.values(summarizePlanChanges(changes)).some((n) => n > 0);

function taskViews(tasks: LoadedPlan["tasks"]) {
  return tasks.map(({ id, title, detail, mode, weekdays, dates }) => ({
    id,
    title,
    detail,
    mode,
    weekdays,
    dates,
  }));
}

export function toPlanSummary(loaded: LoadedPlan) {
  const { plan, tasks, existing } = loaded;
  return {
    ...planFields(plan),
    tasks: taskViews(tasks),
    progress: { done: existing.filter((t) => t.done).length, total: existing.length },
    notApplied: hasChanges(loaded),
  };
}

/** `upcoming` is what "Delete the upcoming to-dos" would remove. */
export function toPlanDetail(loaded: LoadedPlan, today: PlainDate) {
  const { days, existing } = loaded;
  const ahead = existing.filter((t) => !t.done && !t.carried && t.date >= today);
  return {
    ...toPlanSummary(loaded),
    today,
    days,
    todos: existing.map(({ id, source, date, title, done }) => ({
      id,
      source,
      date,
      title,
      done,
    })),
    /** What a plan that is not applied yet would give. */
    next: previewOf({ ...loaded.changes, remove: [] }, existing).firstDays,
    editedByHand: ahead.filter((t) => t.detached).length,
    upcoming: ahead.length,
  };
}

export type PlanSummaryView = ReturnType<typeof toPlanSummary>;
export type PlanDetailView = ReturnType<typeof toPlanDetail>;
