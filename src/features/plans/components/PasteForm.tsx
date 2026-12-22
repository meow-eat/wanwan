"use client";

import { useState } from "react";

import { Callout } from "@/components/ui/Callout";
import { FormField } from "@/components/ui/FormField";
import { Textarea } from "@/components/ui/Input";
import { config } from "@/config";
import { copy } from "@/copy";
import { planDayDates } from "@/domain/plan-apply";
import { pasteList } from "@/domain/plan-fill";
import { fitsIn } from "@/lib/char-count";

import type { PlanDetailView } from "../server/view";
import { FillFooter } from "./FillFooter";
import { FillPreview } from "./FillPreview";
import { useFill } from "./use-fill";

const ROWS = 7;

export function PasteForm({ plan }: { plan: PlanDetailView }) {
  const t = copy.plans;
  const [text, setText] = useState("");
  const days = planDayDates(plan, plan.dayWeekdays);
  const result = pasteList(text, days);
  const lines = result.entries.length + result.leftOver;
  const tooLong = !result.entries.every((e) => fitsIn(config.todo.titleMax)(e.title));
  const fill = useFill(plan, result.entries);
  const unused = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(days.length);

  return (
    <div className="px-page flex flex-1 flex-col gap-3 pb-6">
      <p className="text-text-muted text-body">{t.pasteHint}</p>
      <FormField
        name="list"
        label={t.yourList}
        hint={t.lineCount(lines, days.length)}
        error={tooLong ? copy.fieldErrors.todoTitleLong : undefined}
      >
        {(control) => (
          <Textarea
            {...control}
            rows={ROWS}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        )}
      </FormField>
      {unused.length > 0 && (
        <ul className="text-text-faint text-body">
          {unused.map((line, index) => (
            <li key={index} className="flex justify-between gap-3">
              <span className="min-w-0 break-words line-through">{line}</span>
              <span className="text-danger text-meta font-extrabold">{t.notUsed}</span>
            </li>
          ))}
        </ul>
      )}
      <FillPreview entries={result.entries} today={plan.today} total={t.moreDays} />
      {result.leftOver > 0 && (
        <p
          role="alert"
          className="bg-danger-soft text-danger rounded-field text-body p-3 font-bold"
        >
          {t.extraLines(result.leftOver, days.length)}
        </p>
      )}
      {lines > 0 && result.emptyDays > 0 && (
        <Callout tone="warning">{t.emptyDays(result.emptyDays)}</Callout>
      )}
      <FillFooter fill={fill} disabled={lines === 0 || tooLong} />
    </div>
  );
}
