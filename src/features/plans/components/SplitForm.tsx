"use client";

import { useState } from "react";

import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Segmented } from "@/components/ui/Segmented";
import { Switch } from "@/components/ui/Switch";
import { config } from "@/config";
import { copy } from "@/copy";
import { planDayDates } from "@/domain/plan-apply";
import { type PerDay, splitRange } from "@/domain/plan-fill";
import { fitsIn } from "@/lib/char-count";
import { useFields } from "@/lib/use-fields";

import type { PlanDetailView } from "../server/view";
import { FillFooter } from "./FillFooter";
import { FillPreview } from "./FillPreview";
import { useFill } from "./use-fill";

const perDayChoices: Record<"even" | "one" | "two", PerDay> = { even: "even", one: 1, two: 2 };
type Choice = keyof typeof perDayChoices;

function Field({
  name,
  label,
  placeholder,
  bind,
}: {
  name: string;
  label: string;
  placeholder: string;
  bind: ReturnType<ReturnType<typeof useFields<Record<string, string>>>["bind"]>;
}) {
  return (
    <FormField name={name} label={label} required>
      {(control) => <Input {...control} {...bind} placeholder={placeholder} autoComplete="off" />}
    </FormField>
  );
}

/** Why the days cannot be filled. */
function Why({ children }: { children: string }) {
  return (
    <p role="alert" className="text-danger text-meta font-bold">
      {children}
    </p>
  );
}

export function SplitForm({ plan }: { plan: PlanDetailView }) {
  const t = copy.plans;
  const { values, bind } = useFields({ what: "", from: "", to: "" });
  const [choice, setChoice] = useState<Choice>("even");
  const [skipWeekends, setSkipWeekends] = useState(false);
  const days = planDayDates(plan, plan.dayWeekdays);
  const result = splitRange({ ...values, perDay: perDayChoices[choice], skipWeekends }, days);
  const entries = result?.entries ?? [];
  const tooLong = !entries.every((e) => fitsIn(config.todo.titleMax)(e.title));
  const ready = [values.what.trim(), entries.length, !tooLong].every(Boolean);
  const fill = useFill(plan, entries);

  return (
    <div className="px-page flex flex-1 flex-col gap-3.5 pb-6">
      <Field name="what" label={t.what} placeholder={t.whatPlaceholder} bind={bind("what")} />
      <div className="grid grid-cols-2 gap-3">
        <Field name="from" label={t.from} placeholder={t.fromPlaceholder} bind={bind("from")} />
        <Field name="to" label={t.until} placeholder={t.untilPlaceholder} bind={bind("to")} />
      </div>
      {values.from && values.to && !result && <Why>{t.badRange}</Why>}
      <Segmented
        label={t.perDay}
        options={(Object.keys(perDayChoices) as Choice[]).map((value) => ({
          value,
          label: t.perDayOptions[value],
        }))}
        value={choice}
        onChange={setChoice}
      />
      <div className="rounded-card border-border bg-surface flex items-center gap-3 border p-3.5">
        <span className="min-w-0 flex-1">
          <span className="text-row block font-bold">{t.skipWeekends}</span>
          <span className="text-text-muted text-meta block">{t.usesPlanDays}</span>
        </span>
        <Switch checked={skipWeekends} onChange={setSkipWeekends} label={t.skipWeekends} />
      </div>
      <FillPreview entries={entries} today={plan.today} total={() => t.totalDays(entries.length)} />
      {result && result.leftOver > 0 && (
        <p className="text-danger text-meta font-bold">{t.doesNotFit(result.leftOver)}</p>
      )}
      {tooLong && <Why>{copy.fieldErrors.todoTitleLong}</Why>}
      <FillFooter fill={fill} disabled={!ready} />
    </div>
  );
}
