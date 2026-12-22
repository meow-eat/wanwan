"use client";

import { useRouter } from "next/navigation";

import { config } from "@/config";
import type { PlanDayEntry } from "@/domain/plan-apply";
import { daysToSave } from "@/domain/plan-fill";
import { api, fieldMessage } from "@/lib/api-client";
import { useApiAction } from "@/lib/use-api-action";
import { apiRoutes, routes } from "@/routes";

import type { PlanDetailView } from "../server/view";

/** Saves the day texts of a plan and goes on to `next`. */
export function useSaveDays(plan: PlanDetailView) {
  const router = useRouter();
  const { run, busy, error, message } = useApiAction();

  async function save(days: PlanDayEntry[], next: (id: string) => string = routes.planDays) {
    const written = days
      .map(({ date, title }) => ({ date, title: title.trim() }))
      .filter((day) => day.title);
    const body = {
      days: daysToSave(written, plan, config.plan.maxDays),
      updatedAt: plan.updatedAt,
    };
    await run(
      () => api(apiRoutes.plan(plan.id), "PATCH", body),
      () => {
        router.replace(next(plan.id));
        router.refresh();
      },
    );
  }

  return { save, busy, message: message ?? fieldMessage(error, "days") };
}
