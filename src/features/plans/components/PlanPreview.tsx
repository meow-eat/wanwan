import { CalendarDays } from "lucide-react";

import { Alert } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { IconTile } from "@/components/ui/IconTile";
import { config } from "@/config";
import { copy } from "@/copy";
import type { PlainDate } from "@/domain/plain-date";
import { plainDayAt } from "@/features/events/format";
import { cn } from "@/lib/cn";

import { dayText, plannedDayCount } from "../format";
import type { previewPlan } from "../server/apply";
import type { PlanDetailView } from "../server/view";
import { ApplyActions } from "./ApplyActions";
import { PreviewDays } from "./PreviewDays";

type Preview = Awaited<ReturnType<typeof previewPlan>>;
type Props = { plan: PlanDetailView; preview: Preview; today: PlainDate };

/** Which plan this is and how long it runs. */
function PlanCard({ plan, today }: { plan: PlanDetailView; today: PlainDate }) {
  // Both dates are written the same way: with the year as soon as either is not in this one.
  const withYear = [plan.startDate, plan.endDate].some(
    (date) => date.slice(0, 4) !== today.slice(0, 4),
  );
  const range = `${plainDayAt(plan.startDate, withYear)} → ${plainDayAt(plan.endDate, withYear)}`;
  return (
    <Card className="flex items-center gap-3 px-3.5 py-3">
      <IconTile icon={CalendarDays} large />
      <div className="min-w-0">
        <p className="text-row font-extrabold break-words">{plan.title}</p>
        <p className="text-text-muted text-small">
          {range} · {copy.plans.dayCount(plannedDayCount(plan))}
        </p>
      </div>
    </Card>
  );
}

function problemText({ problem, create }: Preview, today: PlainDate) {
  if (!problem) return null;
  if (problem.code === "TODO_LIMIT") return copy.errors.planDayFull(dayText(problem.date, today));
  const max = config.plan.maxTodos.toLocaleString("en-US");
  return copy.plans.over(create.toLocaleString("en-US"), max);
}

function Stats({ preview }: { preview: Preview }) {
  const t = copy.plans.stats;
  const stats = [
    { label: t.days, value: preview.days, alert: false },
    { label: t.create, value: preview.create, alert: preview.problem?.code === "PLAN_TODO_LIMIT" },
    { label: t.remove, value: preview.remove, alert: preview.remove > 0 },
    { label: t.kept, value: preview.keptByHand, alert: false },
  ];
  return (
    <dl className="rounded-card border-border bg-surface grid grid-cols-4 border py-3.5 text-center">
      {stats.map((stat) => (
        <div key={stat.label} className="flex flex-col-reverse">
          <dt className="text-text-muted text-meta font-extrabold">{stat.label}</dt>
          <dd className={cn("text-heading font-extrabold", stat.alert && "text-danger")}>
            {stat.value.toLocaleString("en-US")}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function PlanPreview({ plan, preview, today }: Props) {
  const t = copy.plans;
  const problem = problemText(preview, today);
  const nothing = preview.create + preview.change + preview.remove === 0;
  return (
    <div className="px-page flex flex-1 flex-col gap-3 pb-6">
      {problem && <Alert>{problem}</Alert>}
      <PlanCard plan={plan} today={today} />
      <Stats preview={preview} />
      {preview.change > 0 && <p className="text-body font-bold">{t.changed(preview.change)}</p>}
      {nothing && <p className="text-body font-bold">{t.upToDate}</p>}
      <PreviewDays days={preview.firstDays} today={today} />
      <p className="text-text-muted text-meta">{t.previewNote}</p>
      <ApplyActions planId={plan.id} disabled={Boolean(problem) || nothing} />
    </div>
  );
}
