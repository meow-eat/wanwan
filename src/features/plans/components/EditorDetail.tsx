"use client";

import { ChevronRight, List } from "lucide-react";

import { SectionTitle } from "@/components/ui/Card";
import { iconSize } from "@/components/ui/icon-size";
import { IconTile } from "@/components/ui/IconTile";
import { Segmented } from "@/components/ui/Segmented";
import { WeekdayToggles } from "@/components/ui/WeekdayToggles";
import { copy } from "@/copy";
import { planModes } from "@/domain/enums";
import type { PlainDate } from "@/domain/plain-date";
import { planDayDates } from "@/domain/plan-apply";

import type { PlanDraft } from "./draft";

type Props = {
  draft: PlanDraft;
  set: (changes: Partial<PlanDraft>) => void;
  /** The days that already have text. */
  filledDays: PlainDate[];
  onPlanDays: () => void;
  busy: boolean;
};

function DayByDay({ draft, set, filledDays, onPlanDays, busy }: Props) {
  const t = copy.plans;
  const range = { startDate: draft.startDate, endDate: draft.endDate };
  const days = draft.endDate < draft.startDate ? [] : planDayDates(range, draft.dayWeekdays);
  const written = new Set(filledDays);
  return (
    <>
      <SectionTitle tight>{t.planDays}</SectionTitle>
      <WeekdayToggles
        label={t.planDays}
        letters={t.weekdayLetters}
        names={t.weekdayNames}
        value={draft.dayWeekdays}
        onChange={(dayWeekdays) => set({ dayWeekdays })}
      />
      <button
        type="button"
        onClick={onPlanDays}
        disabled={busy}
        className="rounded-card border-border bg-surface mt-2.5 flex min-h-row-min w-full items-center gap-3 border p-3.5 text-left"
      >
        <IconTile icon={List} className="bg-cat-movie-bg text-cat-movie-fg" />
        <span className="min-w-0 flex-1">
          <span className="text-row block font-bold">{t.planEachDay}</span>
          <span className="text-text-muted text-meta block">
            {t.filled(days.length, days.filter((day) => written.has(day)).length)}
          </span>
        </span>
        <ChevronRight size={iconSize.sm} aria-hidden className="text-text-faint flex-none" />
      </button>
    </>
  );
}

export function EditorDetail(props: Props) {
  const t = copy.plans;
  const { draft, set } = props;
  return (
    <section>
      <SectionTitle tight>{t.detailedLabel}</SectionTitle>
      <Segmented
        label={t.detailedLabel}
        options={planModes.map((value) => ({ value, label: t.modes[value] }))}
        value={draft.mode}
        onChange={(mode) => set({ mode })}
      />
      <p className="text-text-muted text-meta mt-1.5">{t.modeHints[draft.mode]}</p>
      {draft.mode === "day_by_day" && <DayByDay {...props} />}
    </section>
  );
}
