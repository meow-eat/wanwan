"use client";

import { arrayMove } from "@dnd-kit/sortable";
import { ChevronRight, GripVertical, Plus } from "lucide-react";

import { iconSize } from "@/components/ui/icon-size";
import { SortableList, useSortableRow } from "@/components/ui/Sortable";
import { copy } from "@/copy";

import { taskRepeatText } from "../format";
import type { TaskDraft } from "./draft";

type Props = {
  tasks: TaskDraft[];
  onChange: (tasks: TaskDraft[]) => void;
  onOpen: (task: TaskDraft) => void;
  onAdd: () => void;
};

function TaskRow({ task, onOpen }: { task: TaskDraft; onOpen: () => void }) {
  const { rowRef, rowStyle, handleRef, handleProps } = useSortableRow(task.key);
  return (
    <li ref={rowRef} style={rowStyle} className="bg-surface relative flex items-center gap-1 pl-1">
      <button
        type="button"
        ref={handleRef}
        aria-label={copy.todos.reorder(task.title)}
        className="text-text-faint size-touch flex flex-none cursor-grab touch-none items-center justify-center"
        {...handleProps}
      >
        <GripVertical size={iconSize.sm} aria-hidden />
      </button>
      <button
        type="button"
        onClick={onOpen}
        aria-label={copy.plans.editTask(task.title)}
        className="min-h-row-min flex min-w-0 flex-1 items-center gap-2 pr-3.5 text-left"
      >
        <span className="text-row min-w-0 flex-1 font-bold break-words">{task.title}</span>
        <span className="text-text-muted text-small">{taskRepeatText(task)}</span>
        <ChevronRight size={iconSize.sm} aria-hidden className="text-text-faint flex-none" />
      </button>
    </li>
  );
}

export function TaskList({ tasks, onChange, onOpen, onAdd }: Props) {
  return (
    <div className="rounded-card border-border bg-surface overflow-hidden border">
      <SortableList
        id="plan-tasks"
        ids={tasks.map((task) => task.key)}
        onMove={(from, to) => onChange(arrayMove(tasks, from, to))}
      >
        <ul className="divide-divider divide-y">
          {tasks.map((task) => (
            <TaskRow key={task.key} task={task} onOpen={() => onOpen(task)} />
          ))}
        </ul>
      </SortableList>
      <button
        type="button"
        onClick={onAdd}
        className="text-accent text-row border-divider flex min-h-row-min w-full items-center gap-2 px-3.5 font-extrabold not-first:border-t"
      >
        <Plus size={iconSize.sm} aria-hidden />
        {copy.plans.addTask}
      </button>
    </div>
  );
}
