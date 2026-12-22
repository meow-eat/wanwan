import { Check, ChevronRight, Target } from "lucide-react";
import Link from "next/link";

import { SectionTitle } from "@/components/ui/Card";
import { CardList } from "@/components/ui/CardList";
import { Chip, type ChipTone } from "@/components/ui/Chip";
import { iconSize } from "@/components/ui/icon-size";
import { IconTile } from "@/components/ui/IconTile";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { copy } from "@/copy";
import type { PlainDate } from "@/domain/plain-date";
import { formatPlainMonthDay } from "@/features/events/format";
import { routes } from "@/routes";

import { percentOf, planDaysText, rangeText } from "../format";
import type { PlanSummaryView } from "../server/view";

const tints = [
  "bg-cat-sky-bg text-cat-sky-fg",
  "bg-cat-travel-bg text-cat-travel-fg",
  "bg-warning-soft text-warning-text",
  "bg-cat-movie-bg text-cat-movie-fg",
];

function chipFor(plan: PlanSummaryView, today: PlainDate): { text: string; tone: ChipTone } {
  const t = copy.plans;
  if (plan.notApplied) return { text: t.notApplied, tone: "muted" };
  if (plan.startDate > today) {
    return { text: t.starts(formatPlainMonthDay(plan.startDate)), tone: "warning" };
  }
  return { text: t.active, tone: "success" };
}

function PlanCard({
  plan,
  today,
  tint,
}: {
  plan: PlanSummaryView;
  today: PlainDate;
  tint: string;
}) {
  const chip = chipFor(plan, today);
  return (
    <Link
      href={routes.plan(plan.id)}
      className="rounded-card border-border bg-surface block border p-3.5"
    >
      <span className="flex items-center gap-3">
        <IconTile icon={Target} className={tint} large />
        <span className="min-w-0 flex-1">
          <span className="text-row block font-extrabold break-words">{plan.title}</span>
          <span className="text-text-muted text-meta block">
            {planDaysText(plan)} · {rangeText(plan.startDate, plan.endDate)}
          </span>
        </span>
        <Chip tone={chip.tone}>{chip.text}</Chip>
      </span>
      {plan.progress.total > 0 && (
        <span className="mt-3 flex items-center gap-2.5">
          <ProgressBar
            value={plan.progress.done}
            max={plan.progress.total}
            label={copy.plans.progressLabel}
          />
          <span className="text-meta font-extrabold">{percentOf(plan.progress)}%</span>
        </span>
      )}
    </Link>
  );
}

export function ActivePlans({ plans, today }: { plans: PlanSummaryView[]; today: PlainDate }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {plans.map((plan, index) => (
        <li key={plan.id}>
          <PlanCard plan={plan} today={today} tint={tints[index % tints.length]!} />
        </li>
      ))}
    </ul>
  );
}

type ArchiveProps = { plans: PlanSummaryView[]; count: number; nextCursor: string | null };

export function ArchivedPlans({ plans, count, nextCursor }: ArchiveProps) {
  if (count === 0) return null;
  const t = copy.plans;
  return (
    <section>
      <SectionTitle tight>{t.archived(count)}</SectionTitle>
      <CardList>
        {plans.map((plan) => (
          <li key={plan.id}>
            <Link
              href={routes.plan(plan.id)}
              className="min-h-row-min flex items-center gap-3 px-3.5 py-2.5"
            >
              <IconTile icon={Check} className="bg-surface-muted text-text-muted" />
              <span className="min-w-0 flex-1">
                <span className="text-body block font-extrabold break-words">{plan.title}</span>
                <span className="text-text-muted text-meta block">
                  {t.done} · {rangeText(plan.startDate, plan.endDate)}
                </span>
              </span>
              <ChevronRight size={iconSize.sm} aria-hidden className="text-text-faint flex-none" />
            </Link>
          </li>
        ))}
      </CardList>
      {nextCursor && (
        <Link
          href={routes.archivedPlansFrom(nextCursor)}
          className="text-accent min-h-touch text-body flex items-center justify-center font-extrabold"
        >
          {t.olderArchived}
        </Link>
      )}
    </section>
  );
}
