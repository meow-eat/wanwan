import Link from "next/link";

import { buttonClass } from "@/components/ui/Button";
import { Callout } from "@/components/ui/Callout";
import { copy } from "@/copy";
import { routes } from "@/routes";

import type { PlanDetailView } from "../server/view";
import { ArchivePlan } from "./ArchivePlan";
import { DayLines } from "./DayLines";
import { DeletePlan } from "./DeletePlan";
import { comingUp, lastDays, nextDays } from "./detail-days";
import { FinishedCard, NotAppliedCard, ProgressCard, TodayCard } from "./DetailCards";

/** Where the plan stands decides what leads the page. */
function stateOf(plan: PlanDetailView) {
  if (plan.notApplied) return "notApplied";
  return plan.endDate < plan.today ? "finished" : "running";
}

export function PlanDetail({ plan }: { plan: PlanDetailView }) {
  const t = copy.plans;
  const state = stateOf(plan);
  const lists = {
    notApplied: { title: t.whatYouGet, lines: nextDays(plan) },
    finished: { title: t.lastDays, lines: lastDays(plan) },
    running: { title: t.comingUp, lines: comingUp(plan) },
  };
  return (
    <div className="px-page flex flex-1 flex-col gap-2.5 pb-6">
      {state === "notApplied" && <NotAppliedCard planId={plan.id} />}
      {state === "running" && <TodayCard plan={plan} />}
      {state === "finished" && <FinishedCard plan={plan} />}
      <ProgressCard plan={plan} />
      <DayLines {...lists[state]} today={plan.today} />
      {state === "running" && plan.editedByHand > 0 && (
        <Callout tone="warning">{t.editedByHand(plan.editedByHand)}</Callout>
      )}
      <div className="mt-auto flex flex-col gap-1 pt-4">
        {plan.status === "active" && plan.endDate < plan.today && (
          <ArchivePlan planId={plan.id} updatedAt={plan.updatedAt} />
        )}
        {state === "running" && (
          <Link href={routes.home} className={buttonClass()}>
            {copy.common.goToToday}
          </Link>
        )}
        <DeletePlan planId={plan.id} upcoming={plan.upcoming} />
      </div>
    </div>
  );
}
