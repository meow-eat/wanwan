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
  return (
    <>
      <IconButton label={copy.groups.edit} onClick={() => setOpen(true)}>
        <Pencil size={iconSize.md} aria-hidden />
      </IconButton>
      <Sheet open={open} onClose={() => setOpen(false)} title={copy.groups.edit}>
        {/* Mounted only while open, so it always starts from the saved values. The key restarts
            it from the latest values once a refresh brings a newer `updatedAt`. */}
        {open && (
          <GroupForm
            key={group.updatedAt}
            group={group}
            onSaved={() => setOpen(false)}
            onReload={() => router.refresh()}
          />
        )}
      </Sheet>
    </>
  );
}
