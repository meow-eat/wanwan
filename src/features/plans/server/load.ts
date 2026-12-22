import "server-only";

import type { Tx } from "@/db/scope";
import type { PlainDate } from "@/domain/plain-date";
import { planChanges, type PlanTodo } from "@/domain/plan-apply";
import { AppError } from "@/lib/errors";
import { isUuid } from "@/lib/uuid";

import * as repo from "./repository";

export type PlanRow = NonNullable<Awaited<ReturnType<typeof repo.selectPlan>>>;
type TodoRow = Awaited<ReturnType<typeof repo.selectPlanTodos>>[number];

/** A plan that is not the viewer's is a 404, the same as one that does not exist. */
export async function requirePlan(tx: Tx, userId: string, id: string) {
  const row = isUuid(id) ? await repo.selectPlan(tx, userId, id) : undefined;
  if (!row) throw new AppError("NOT_FOUND");
  return row;
}

function toPlanTodo(row: TodoRow): PlanTodo {
  return {
    id: row.id,
    source: row.planSource!,
    planTaskId: row.planTaskId,
    planDate: row.planDate!,
    date: row.date,
    title: row.title,
    detail: row.detail,
    done: row.doneAt !== null,
    detached: row.detached,
    carried: row.carriedDays > 0,
  };
}

const byPlan = <T extends { planId: string | null }>(rows: T[], planId: string) =>
  rows.filter((row) => row.planId === planId);

/**
 * Each plan with its tasks, days, to-dos and what Apply would change now. A fixed number of
 * queries however many plans there are.
 */
export async function loadPlans(tx: Tx, userId: string, plans: PlanRow[], today: PlainDate) {
  const ids = plans.map((plan) => plan.id);
  if (ids.length === 0) return [];
  // One after the other: a transaction has one connection, which runs one query at a time.
  const tasks = await repo.selectTasks(tx, ids);
  const days = await repo.selectDays(tx, ids);
  const skips = await repo.selectSkips(tx, ids);
  const todos = await repo.selectPlanTodos(tx, userId, ids);

  return plans.map((plan) => {
    const own = {
      tasks: byPlan(tasks, plan.id),
      days: byPlan(days, plan.id).map(({ date, title }) => ({ date, title })),
      existing: byPlan(todos, plan.id).map(toPlanTodo),
    };
    const changes = planChanges({
      range: plan,
      tasks: own.tasks,
      days: plan.mode === "day_by_day" ? own.days : [],
      dayWeekdays: plan.dayWeekdays,
      existing: own.existing,
      skips: byPlan(skips, plan.id),
      today,
    });
    return { plan, ...own, changes };
  });
}

export type LoadedPlan = Awaited<ReturnType<typeof loadPlans>>[number];

export async function loadPlan(tx: Tx, userId: string, id: string, today: PlainDate) {
  const plan = await requirePlan(tx, userId, id);
  const [loaded] = await loadPlans(tx, userId, [plan], today);
  return loaded!;
}
