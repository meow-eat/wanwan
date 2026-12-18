"use client";

import { Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { iconSize } from "@/components/ui/icon-size";
import { IconButton } from "@/components/ui/IconButton";
import { Sheet } from "@/components/ui/Sheet";
import { copy } from "@/copy";

import { type EditableGroup, GroupForm } from "./GroupForm";

export function EditGroupButton({ group }: { group: EditableGroup }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // The form restarts only when the person asks for the latest values, never on a background
  // refresh, so what they are typing is not lost. `formStamp` is the key that restarts it.
  const [formStamp, setFormStamp] = useState(group.updatedAt);
  const [wantsLatest, setWantsLatest] = useState(false);
  if (wantsLatest && group.updatedAt !== formStamp) {
    setFormStamp(group.updatedAt);
    setWantsLatest(false);
  }
  const openSheet = () => {
    setWantsLatest(false);
    setOpen(true);
  };
  const reload = () => {
    setWantsLatest(true);
    router.refresh();
  };
  return (
    <>
      <IconButton label={copy.groups.edit} onClick={openSheet}>
        <Pencil size={iconSize.md} aria-hidden />
      </IconButton>
      <Sheet open={open} onClose={() => setOpen(false)} title={copy.groups.edit}>
        {/* Mounted only while open, so it always starts from the saved values. */}
        {open && (
          <GroupForm
            key={formStamp}
            group={group}
            onSaved={() => setOpen(false)}
            onReload={reload}
          />
        )}
      </Sheet>
    </>
  );
}
