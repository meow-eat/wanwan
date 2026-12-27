"use client";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormActions } from "@/components/ui/FormActions";
import { FormField } from "@/components/ui/FormField";
import { Input, Textarea } from "@/components/ui/Input";
import { Segmented } from "@/components/ui/Segmented";
import { copy } from "@/copy";
import { FindDateLink } from "@/features/poll/components/FindDateLink";
import { PollDates } from "@/features/poll/components/PollDates";
import { type ApiError, errorMessage, fieldMessage } from "@/lib/api-client";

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

function FormAlert({ error }: { error: ApiError | null }) {
  const message = error ? errorMessage(error) : undefined;
  return message ? <Alert>{message}</Alert> : null;
}

/** The two tabs of a new event, shown once "Find a date" is chosen so there is a way back. */
function ModeSwitch({
  shown,
  form,
  friendsIds,
}: {
  shown: boolean;
  form: ReturnType<typeof useEventForm>;
  friendsIds: string[];
}) {
  if (!shown) return null;
  return (
    <Segmented
      compact
      label={copy.poll.mode}
      options={[
        { value: "time", label: copy.poll.setTime },
        { value: "poll", label: copy.poll.findDate },
      ]}
      value="poll"
      onChange={(mode) => form.setFinding(mode === "poll", friendsIds)}
    />
  );
}

function submitLabel(editing: boolean, finding: boolean) {
  if (editing) return copy.events.saveChanges;
  return finding ? copy.poll.start : copy.events.save;
}

/** The When card, or the dates to vote on. A vote's dates cannot be edited, so it shows nothing then. */
function DateSection({
  form,
  today,
  tz,
  friendsIds,
  editing,
}: {
  form: ReturnType<typeof useEventForm>;
  today: string;
  tz: string;
  friendsIds: string[];
  editing: boolean;
}) {
  const { values, set, error } = form;
  if (values.finding) {
    if (editing) return null;
    return (
      <PollDates
        options={values.pollOptions}
        onChange={(options) => set("pollOptions", options)}
        message={fieldMessage(error, "pollOptions")}
        today={today}
        tz={tz}
      />
    );
  }
  return (
    <WhenCard
      values={values}
      onChange={form.patch}
      error={error}
      today={today}
      aside={
        editing ? null : (
          <FindDateLink
            enabled={friendsIds.length > 0}
            onClick={() => form.setFinding(true, friendsIds)}
          />
        )
      }
    />
  );
}

/** One form for a new event and for editing one, as the design has one layout for both. */
export function EventForm(props: Props) {
  const { initial, groups, ownCategories, groupCategories, tz, today, existing } = props;
  const t = copy.events;
  const form = useEventForm({ initial, existing, tz });
  const { values, set, error } = form;
  const picker = useGroupCategories(ownCategories, values.groupId, groupCategories);
  const editingPoll = !!existing && values.finding;
  const friendsIds = groups.filter((group) => group.kind === "friends").map((group) => group.id);
  // Only the creator moves an event to another group or hides it.
  const canMove = existing?.canMove ?? true;

  return (
    <div className="px-page flex flex-1 flex-col gap-4 pb-8">
      <ModeSwitch shown={!existing && values.finding} form={form} friendsIds={friendsIds} />
      <form onSubmit={form.onSubmit} className="flex flex-col gap-4" noValidate>
        <FormAlert error={error} />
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
        {canMove && !editingPoll && (
          <WherePicker
            groups={groups}
            value={values.groupId}
            onChange={form.setGroup}
            friendsOnly={values.finding}
          />
        )}
        <DateSection
          form={form}
          today={today}
          tz={tz}
          friendsIds={friendsIds}
          editing={!!existing}
        />
        <PlaceLinkCard values={values} set={set} error={error} />
        <EventCategoryPicker
          categories={picker.categories}
          value={values.categoryId}
          onChange={(id) => set("categoryId", id)}
          isLoading={picker.isLoading}
          failed={picker.failed}
        />
        {!values.finding && <AddMore values={values} set={set} today={today} canHide={canMove} />}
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
            {submitLabel(!!existing, values.finding)}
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
