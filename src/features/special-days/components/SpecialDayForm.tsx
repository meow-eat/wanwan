"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ChoiceChips } from "@/components/ui/ChoiceChips";
import { FormActions } from "@/components/ui/FormActions";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Segmented } from "@/components/ui/Segmented";
import { copy } from "@/copy";
import { type SpecialDayKind, specialDayKinds, specialDayRepeats } from "@/domain/enums";
import { errorMessage, fieldMessage } from "@/lib/api-client";
import { routes } from "@/routes";

import { DateField } from "./DateField";
import { DeleteSpecialDay } from "./DeleteSpecialDay";
import { RemindRow } from "./RemindRow";
import { useSpecialDayForm } from "./use-special-day-form";

export type FormSpecialDay = {
  id: string;
  kind: SpecialDayKind;
  name: string;
  date: string;
  repeat: (typeof specialDayRepeats)[number];
  /** ISO time the page was read; sent back so the server can refuse a stale save. */
  updatedAt: string;
};

type Props = {
  /** Present when editing. The kind is then fixed (decisions/015). */
  existing?: FormSpecialDay;
  /** An anniversary needs a person to share it with. */
  hasPerson: boolean;
  today: string;
};

/** One form for a new special day and for editing one, as the design has one layout for both. */
export function SpecialDayForm({ existing, hasPerson, today }: Props) {
  const t = copy.specialDays;
  const form = useSpecialDayForm(existing, today);
  const { error, kind } = form;
  const message = error ? errorMessage(error) : undefined;
  const kinds = specialDayKinds.filter((value) => hasPerson || value !== "anniversary");

  const title = existing ? t.editTitle[kind] : t.newTitle[kind];

  return (
    <>
      <PageHeader title={title} back={routes.specialDays} close />
      <div className="px-page flex flex-1 flex-col gap-4 pb-8">
        <form onSubmit={form.onSubmit} className="flex flex-1 flex-col gap-4" noValidate>
          {message && <Alert>{message}</Alert>}
          {!existing && (
            <div>
              <p className="text-text-muted text-meta mb-1.5 font-extrabold tracking-wide uppercase">
                {t.type}
              </p>
              <Segmented
                label={t.type}
                value={kind}
                onChange={form.setKind}
                options={kinds.map((value) => ({ value, label: t.kinds[value] }))}
              />
            </div>
          )}
          <FormField name="name" label={t.name} required error={fieldMessage(error, "name")}>
            {(control) => (
              <Input
                {...control}
                value={form.name}
                onChange={(event) => form.setName(event.target.value)}
                placeholder={t.namePlaceholder[kind]}
                autoComplete="off"
              />
            )}
          </FormField>
          <DateField
            kind={kind}
            repeat={form.repeat}
            value={form.date}
            onChange={form.setDate}
            today={today}
            error={fieldMessage(error, "date")}
          />
          {kind !== "birthday" && (
            <ChoiceChips
              name="repeat"
              label={t.repeat}
              value={form.repeat}
              onChange={form.setRepeat}
              options={specialDayRepeats.map((value) => ({ value, label: t.repeats[value] }))}
            />
          )}
          <RemindRow />
          <FormActions className="mt-auto">
            <Button type="submit" disabled={form.busy}>
              {existing ? t.saveChanges : t.save}
            </Button>
            {existing && <DeleteSpecialDay id={existing.id} name={existing.name} />}
          </FormActions>
        </form>
      </div>
    </>
  );
}
