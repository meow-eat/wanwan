"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button, buttonClass } from "@/components/ui/Button";
import { CardList } from "@/components/ui/CardList";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { config } from "@/config";
import { copy } from "@/copy";
import type { PlainDate } from "@/domain/plain-date";
import { planDayDates } from "@/domain/plan-apply";
import { routes } from "@/routes";

import { dayText } from "../format";
import type { PlanDetailView } from "../server/view";
import { useSaveDays } from "./use-plan-days";

/** One field for each picked day. Both helpers save what is typed before they open. */
export function PlanDaysForm({ plan }: { plan: PlanDetailView }) {
  const t = copy.plans;
  const dates = planDayDates(plan, plan.dayWeekdays);
  const [texts, setTexts] = useState<Record<PlainDate, string>>(() =>
    Object.fromEntries(plan.days.map((day) => [day.date, day.title])),
  );
  const { save, busy, message } = useSaveDays(plan);
  // Text on a day outside the picked weekdays is kept: the person may pick that day again.
  const all = () => Object.entries(texts).map(([date, title]) => ({ date, title }));
  const helper = buttonClass("secondary", "flex-1");

  return (
    <div className="px-page flex flex-1 flex-col gap-3">
      <div className="flex gap-2.5">
        <button
          type="button"
          disabled={busy}
          className={helper}
          onClick={() => save(all(), routes.planSplit)}
        >
          {t.split}
        </button>
        <button
          type="button"
          disabled={busy}
          className={helper}
          onClick={() => save(all(), routes.planPaste)}
        >
          {t.paste}
        </button>
      </div>
      {message && <Alert>{message}</Alert>}
      {dates.length === 0 && <p className="text-text-muted text-body">{t.noDays}</p>}
      <CardList>
        {dates.map((date) => (
          <li key={date} className="p-3.5">
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor={date} className="text-body font-extrabold">
                {dayText(date, plan.today)}
              </label>
              {date === plan.today && <Chip>{t.today}</Chip>}
            </div>
            <Input
              id={date}
              aria-label={t.dayLabel(dayText(date, plan.today))}
              value={texts[date] ?? ""}
              placeholder={t.dayPlaceholder}
              maxLength={config.todo.titleMax}
              onChange={(e) => setTexts((current) => ({ ...current, [date]: e.target.value }))}
              autoComplete="off"
            />
          </li>
        ))}
      </CardList>
      <div className="bg-bg sticky bottom-0 mt-auto py-3">
        <Button disabled={busy} onClick={() => save(all(), routes.editPlan)}>
          {t.saveDays}
        </Button>
      </div>
    </div>
  );
}
