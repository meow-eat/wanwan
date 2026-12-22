import "server-only";

import { notFound, redirect } from "next/navigation";

import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import { plainDateIn } from "@/domain/zoned-time";
import { requireUser } from "@/features/auth/server/current-user";
import { AppError } from "@/lib/errors";
import { isUuid } from "@/lib/uuid";
import { routes } from "@/routes";

import { previewPlan } from "./apply";
import { countArchived, getPlan, listPlans } from "./service";

export async function requirePlanPage(id: string) {
  const user = await requireUser();
  try {
    return { user, plan: await getPlan(getDb(), user, id, systemClock.now()) };
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  }
}

/** For the pages that change a plan: an archived one only shows its detail. */
export async function requireEditablePlan(id: string) {
  const page = await requirePlanPage(id);
  if (page.plan.status === "archived") redirect(routes.plan(id));
  return page;
}

export async function loadPreview(id: string) {
  const { user, plan } = await requireEditablePlan(id);
  const now = systemClock.now();
  const preview = await previewPlan(getDb(), user, id, now);
  return { plan, preview, today: plainDateIn(now, user.timezone) };
}

export async function loadPlanList(cursor: string | undefined) {
  const user = await requireUser();
  const now = systemClock.now();
  const before = cursor && isUuid(cursor) ? cursor : undefined;
  // One after the other: each is its own short transaction, and the page has no query budget.
  const active = await listPlans(getDb(), user, { status: "active" }, now);
  const archived = await listPlans(getDb(), user, { status: "archived", cursor: before }, now);
  return {
    today: plainDateIn(now, user.timezone),
    active: active.plans,
    archived: archived.plans,
    nextCursor: archived.nextCursor,
    archivedCount: await countArchived(getDb(), user, now),
  };
}
