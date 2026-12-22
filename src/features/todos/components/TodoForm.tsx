"use client";

import { Bell, CalendarDays } from "lucide-react";
import Link from "next/link";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ComingSoonRow } from "@/components/ui/ComingSoonRow";
import { DateField } from "@/components/ui/DateField";
import { DeleteAction } from "@/components/ui/DeleteAction";
import { FormActions } from "@/components/ui/FormActions";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { config } from "@/config";
import { copy } from "@/copy";
import { formatPlainDay } from "@/features/events/format";
import { errorMessage, fieldMessage } from "@/lib/api-client";
import { formatPlainMonthDay } from "@/lib/format-plain-date";
import { apiRoutes, routes } from "@/routes";

import type { TodoView } from "../server/service";
import { SoonField } from "./SoonField";
import { type TodoSaved, useTodoForm } from "./use-todo-form";

type Props = {
  /** Present when editing. */
  existing?: TodoView;
  today: string;
  /** The day a new to-do starts on. */
  day: string;
  onSaved: (saved: TodoSaved) => void;
  onDeleted: () => void;
};

/** "Today, Dec 16" for today, "Sat, Dec 19" for another day, as the design writes the day. */
function dayText(date: string, today: string) {
  return date === today
    ? copy.todos.todayOn(formatPlainMonthDay(date))
    : formatPlainDay(date, today);
}

/**
 * Past days are not offered: a to-do put there would be carried to today at once. A to-do that
 * already sits on an older day (ticked, say) keeps its own day as the lowest choice.
 */
function earliestDay(existingDate: string | undefined, today: string) {
  return existingDate !== undefined && existingDate < today ? existingDate : today;
}

function PlanRow({ plan }: { plan: NonNullable<TodoView["plan"]> }) {
  const t = copy.plans;
  return (
    <div>
      <Link
        href={routes.plan(plan.id)}
        className="min-h-touch flex items-center justify-between gap-3"
      >
        <span>
          <span className="text-row block font-bold">{t.rowTitle}</span>
          <span className="text-text-muted text-meta block">{t.rowHint}</span>
        </span>
        <span className="text-accent text-body font-extrabold break-words">{plan.title}</span>
      </Link>
      <p className="text-text-muted text-meta">{t.onlyThis}</p>
    </div>
  );
}

/** One form for a new to-do and for editing one, as the design has one layout for both. */
export function TodoForm({ existing, today, day, onSaved, onDeleted }: Props) {
  const t = copy.todos;
  const form = useTodoForm(existing, day, onSaved);
  const message = form.error ? errorMessage(form.error) : undefined;

  return (
    <form onSubmit={form.onSubmit} className="flex flex-col gap-3.5" noValidate>
      {message && <Alert>{message}</Alert>}
      <FormField name="title" label={t.what} required error={fieldMessage(form.error, "title")}>
        {(control) => (
          <Input
            {...control}
            defaultValue={existing?.title}
            placeholder={t.whatPlaceholder}
            autoComplete="off"
          />
        )}
      </FormField>
      {/* `relative` is on the row so the calendar opens as wide as both fields, not half. */}
      <div className="relative grid grid-cols-2 gap-3">
        <DateField
          name="date"
          label={t.day}
          buttonLabel={t.dayLabel}
          icon={CalendarDays}
          required
          error={fieldMessage(form.error, "date")}
          value={form.date}
          text={dayText(form.date, today)}
          onChange={form.setDate}
          today={today}
          min={earliestDay(existing?.date, today)}
          max={config.todo.lastDate}
          calendarSpansRow
        />
        <SoonField name="remind" label={t.remind} icon={Bell} />
      </div>
      <SoonField name="note" label={t.note} />
      {existing?.plan ? (
        <PlanRow plan={existing.plan} />
      ) : (
        <ComingSoonRow title={t.plan} hint={t.planHint} />
      )}
      <FormActions>
        <Button type="submit" disabled={form.busy}>
          {existing ? t.saveChanges : t.add}
        </Button>
        {existing && (
          <DeleteAction
            label={t.delete}
            outlined
            path={apiRoutes.todo(existing.id)}
            onDeleted={onDeleted}
            sheet={{
              title: t.deleteTitle(existing.title),
              body: t.deleteBody,
              confirmLabel: t.delete,
              cancelLabel: t.keep,
            }}
          />
        )}
      </FormActions>
    </form>
  );
}
