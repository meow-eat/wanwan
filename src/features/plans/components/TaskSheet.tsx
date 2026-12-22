"use client";

import { type FormEvent, useState } from "react";

import { Button } from "@/components/ui/Button";
import { FormActions } from "@/components/ui/FormActions";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import { TextButton } from "@/components/ui/TextButton";
import { WeekdayToggles } from "@/components/ui/WeekdayToggles";
import { config } from "@/config";
import { copy } from "@/copy";
import { planTaskModes } from "@/domain/enums";
import type { PlainDate } from "@/domain/plain-date";

import { rangeText } from "../format";
import type { TaskDraft } from "./draft";
import { TaskDates } from "./TaskDates";

type Range = { today: PlainDate; startDate: PlainDate; endDate: PlainDate };

type Props = Range & {
  initial: TaskDraft;
  isNew: boolean;
  onSave: (task: TaskDraft) => void;
  onDelete: () => void;
  onClose: () => void;
};

function Repeat({
  task,
  set,
  ...range
}: Range & {
  task: TaskDraft;
  set: (changes: Partial<TaskDraft>) => void;
}) {
  const t = copy.plans;
  return (
    <div className="flex flex-col gap-2.5">
      <Segmented
        label={t.repeat}
        options={planTaskModes.map((value) => ({ value, label: t.repeats[value] }))}
        value={task.mode}
        onChange={(mode) => set({ mode })}
      />
      {task.mode === "daily" && (
        <p className="text-text-muted text-meta">
          {t.runsEveryDay(rangeText(range.startDate, range.endDate))}
        </p>
      )}
      {task.mode === "weekdays" && (
        <WeekdayToggles
          label={t.repeat}
          letters={t.weekdayLetters}
          names={t.weekdayNames}
          value={task.weekdays}
          onChange={(weekdays) => set({ weekdays })}
        />
      )}
      {task.mode === "dates" && (
        <TaskDates {...range} dates={task.dates} onChange={(dates) => set({ dates })} />
      )}
    </div>
  );
}

/** Add or edit one task. It changes the editor's draft; nothing is sent until the plan is saved. */
export function TaskSheet({ initial, isNew, onSave, onDelete, onClose, ...range }: Props) {
  const t = copy.plans;
  const [task, setTask] = useState(initial);
  const [missing, setMissing] = useState(false);
  const set = (changes: Partial<TaskDraft>) => setTask((current) => ({ ...current, ...changes }));
  const noDates = task.mode === "dates" && task.dates.length === 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    const title = task.title.trim();
    if (!title || noDates) return setMissing(true);
    onSave({ ...task, title });
  }

  return (
    <Sheet open onClose={onClose} title={isNew ? t.addTaskTitle : t.editTaskTitle}>
      <form onSubmit={submit} className="flex flex-col gap-3.5" noValidate>
        <FormField
          name="task"
          label={t.task}
          required
          error={missing && !task.title.trim() ? copy.fieldErrors.required : undefined}
        >
          {(control) => (
            <Input
              {...control}
              value={task.title}
              maxLength={config.todo.titleMax}
              onChange={(e) => set({ title: e.target.value })}
              autoComplete="off"
            />
          )}
        </FormField>
        <FormField name="detail" label={t.taskDetail} hint={t.taskDetailHint}>
          {(control) => (
            <Input
              {...control}
              value={task.detail}
              maxLength={config.todo.titleMax}
              onChange={(e) => set({ detail: e.target.value })}
              autoComplete="off"
            />
          )}
        </FormField>
        <Repeat {...range} task={task} set={set} />
        {missing && noDates && (
          <p role="alert" className="text-danger text-meta font-bold">
            {copy.fieldErrors.required}
          </p>
        )}
        <FormActions>
          <Button type="submit">{isNew ? t.addTask : t.saveTask}</Button>
          {!isNew && (
            <TextButton tone="danger" onClick={onDelete}>
              {t.deleteTask}
            </TextButton>
          )}
        </FormActions>
      </form>
    </Sheet>
  );
}
