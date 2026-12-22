"use client";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormActions } from "@/components/ui/FormActions";
import { FormField } from "@/components/ui/FormField";
import { Input, Textarea } from "@/components/ui/Input";
import { copy } from "@/copy";
import { errorMessage, fieldMessage } from "@/lib/api-client";

import type { EventFormValues } from "../form-values";
import { useEventForm } from "../hooks/use-event-form";
import { type PickableCategory, useGroupCategories } from "../hooks/use-group-categories";
import { AddMore } from "./AddMore";
import { DeleteEventSection } from "./DeleteEventSection";
import { EventCategoryPicker } from "./EventCategoryPicker";
import { PlaceLinkCard } from "./PlaceLinkCard";
import { WhenCard } from "./WhenCard";
import { type WhereGroup, WherePicker } from "./WherePicker";

type Props = {
  initial: EventFormValues;
  groups: WhereGroup[];
  /** The person's own categories, and those of the event's group when editing. */
  ownCategories: PickableCategory[];
  groupCategories: Record<string, PickableCategory[]>;
  tz: string;
  /** Today in the person's zone, so a date in another year shows its year. */
  today: string;
  /** Present when editing. */
  existing?: {
    id: string;
    updatedAt: string;
    /** "monthly", "every 2 weeks": how the delete sheet words the series; null for a single event. */
    repeatWord: string | null;
    canMove: boolean;
  };
};

/** One form for a new event and for editing one, as the design has one layout for both. */
export function EventForm(props: Props) {
  const { initial, groups, ownCategories, groupCategories, tz, today, existing } = props;
  const t = copy.events;
  const form = useEventForm({ initial, existing, tz });
  const { values, set, error } = form;
  const picker = useGroupCategories(ownCategories, values.groupId, groupCategories);
  const message = error ? errorMessage(error) : undefined;
  // Only the creator moves an event to another group or hides it.
  const canMove = existing?.canMove ?? true;

  return (
    <div className="px-page flex flex-1 flex-col gap-4 pb-8">
      <form onSubmit={form.onSubmit} className="flex flex-col gap-4" noValidate>
        {message && <Alert>{message}</Alert>}
        <FormField name="title" label={t.title} required error={fieldMessage(error, "title")}>
          {(control) => (
            <Input
              {...control}
              value={values.title}
              onChange={(event) => set("title", event.target.value)}
              placeholder={t.titlePlaceholder}
              autoComplete="off"
            />
          )}
        </FormField>
        {canMove && <WherePicker groups={groups} value={values.groupId} onChange={form.setGroup} />}
        <WhenCard values={values} set={set} error={error} today={today} />
        <PlaceLinkCard values={values} set={set} error={error} />
        <EventCategoryPicker
          categories={picker.categories}
          value={values.categoryId}
          onChange={(id) => set("categoryId", id)}
          isLoading={picker.isLoading}
          failed={picker.failed}
        />
        <AddMore values={values} set={set} today={today} canHide={canMove} />
        <FormField name="note" label={t.note} error={fieldMessage(error, "note")}>
          {(control) => (
            <Textarea
              {...control}
              rows={2}
              value={values.note}
              onChange={(event) => set("note", event.target.value)}
              placeholder={t.notePlaceholder}
            />
          )}
        </FormField>
        <FormActions>
          <Button type="submit" disabled={form.busy}>
            {existing ? t.saveChanges : t.save}
          </Button>
          {existing && (
            <DeleteEventSection
              id={existing.id}
              title={values.title}
              frequency={existing.repeatWord}
            />
          )}
        </FormActions>
      </form>
    </div>
  );
}
