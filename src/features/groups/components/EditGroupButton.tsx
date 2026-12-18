"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";

import { iconSize } from "@/components/ui/icon-size";
import { IconButton } from "@/components/ui/IconButton";
import { Sheet } from "@/components/ui/Sheet";
import { copy } from "@/copy";

import { type EditableGroup, GroupForm } from "./GroupForm";

export function EditGroupButton({ group }: { group: EditableGroup }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton label={copy.groups.edit} onClick={() => setOpen(true)}>
        <Pencil size={iconSize.md} aria-hidden />
      </IconButton>
      <Sheet open={open} onClose={() => setOpen(false)} title={copy.groups.edit}>
        {/* Mounted only while open, so it always starts from the saved values. */}
        {open && <GroupForm group={group} onSaved={() => setOpen(false)} />}
      </Sheet>
    </>
  );
}
