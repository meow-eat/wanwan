"use client";

import { useState } from "react";

import { SectionTitle } from "@/components/ui/Card";
import { config } from "@/config";
import { copy } from "@/copy";
import type { PlainDate } from "@/domain/plain-date";

import { blankTask, type PlanDraft, type TaskDraft } from "./draft";
import { TaskList } from "./TaskList";
import { TaskSheet } from "./TaskSheet";

type Props = { draft: PlanDraft; today: PlainDate; onChange: (tasks: TaskDraft[]) => void };

/** The task list of the editor and the sheet over it. */
export function EditorTasks({ draft, today, onChange }: Props) {
  const [open, setOpen] = useState<TaskDraft | null>(null);
  const [added, setAdded] = useState(0);
  const { tasks } = draft;
  const isNew = open !== null && !tasks.some((task) => task.key === open.key);

  function add() {
    if (tasks.length >= config.plan.maxTasks) return;
    setOpen(blankTask(`new-${added}`));
    setAdded(added + 1);
  }

  function save(saved: TaskDraft) {
    onChange(
      isNew ? [...tasks, saved] : tasks.map((task) => (task.key === saved.key ? saved : task)),
    );
    setOpen(null);
  }

  return (
    <section>
      <SectionTitle tight>{copy.plans.tasks}</SectionTitle>
      <p className="text-text-muted text-meta mb-1.5">{copy.plans.taskHints[draft.mode]}</p>
      <TaskList tasks={tasks} onChange={onChange} onOpen={setOpen} onAdd={add} />
      {tasks.length >= config.plan.maxTasks && (
        <p className="text-text-muted text-meta mt-1.5">{copy.fieldErrors.planTooManyTasks}</p>
      )}
      {open && (
        <TaskSheet
          key={open.key}
          initial={open}
          isNew={isNew}
          today={today}
          startDate={draft.startDate}
          endDate={draft.endDate}
          onSave={save}
          onDelete={() => {
            onChange(tasks.filter((task) => task.key !== open.key));
            setOpen(null);
          }}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}
