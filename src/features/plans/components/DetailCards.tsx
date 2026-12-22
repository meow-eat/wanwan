import { Clock } from "lucide-react";
import Link from "next/link";

import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconTile } from "@/components/ui/IconTile";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { copy } from "@/copy";
import { formatPlainMonthDay } from "@/features/events/format";
import { routes } from "@/routes";

import { dayText, percentOf, planDaysText, rangeText } from "../format";
import type { PlanDetailView } from "../server/view";
import { todayTitles } from "./detail-days";

export function NotAppliedCard({ planId }: { planId: string }) {
  const t = copy.plans;
  return (
    <Card className="p-3.5">
      <div className="mb-3 flex gap-3">
        <IconTile icon={Clock} className="bg-warning-soft text-warning-text" />
        <span>
          <span className="text-row block font-extrabold">{t.notAppliedTitle}</span>
          <span className="text-text-muted text-small block">{t.notAppliedBody}</span>
        </span>
      </div>
      <Link href={routes.planPreview(planId)} className={buttonClass()}>
        {t.preview}
      </Link>
    </Card>
  );
}

export function TodayCard({ plan }: { plan: PlanDetailView }) {
  const t = copy.plans;
  const [first, ...rest] = todayTitles(plan);
  return (
    <div className="rounded-card bg-cat-movie-bg p-3.5">
      <p className="text-cat-movie-fg text-meta font-extrabold tracking-wide uppercase">
        {t.todayCard(dayText(plan.today, plan.today))}
      </p>
      <p className="text-row font-extrabold break-words">{first ?? t.nothingToday}</p>
      {rest.length > 0 && <p className="text-text-muted text-small">+ {rest.join(", ")}</p>}
    </div>
  );
}

export function FinishedCard({ plan }: { plan: PlanDetailView }) {
  const t = copy.plans;
  return (
    <div className="rounded-card bg-success-soft text-success p-3.5">
      <p className="text-meta font-extrabold tracking-wide uppercase">
        {t.finished(formatPlainMonthDay(plan.endDate))}
      </p>
      <p className="text-row font-extrabold">{t.youDid(plan.progress.done, plan.progress.total)}</p>
    </div>
  );
}

export function ProgressCard({ plan }: { plan: PlanDetailView }) {
  const t = copy.plans;
  const { done, total } = plan.progress;
  return (
    <Card className="flex items-center gap-4 p-3.5">
      <div>
        <p className="text-title font-extrabold">{percentOf(plan.progress)}%</p>
        <p className="text-text-muted text-meta">
          {total ? t.progress(done, total) : t.notStarted}
        </p>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex">
          <ProgressBar value={done} max={total} label={t.progressLabel} />
        </div>
        <p className="text-text-muted text-meta">
          {planDaysText(plan)} · {rangeText(plan.startDate, plan.endDate)}
        </p>
      </div>
    </Card>
  );
}
