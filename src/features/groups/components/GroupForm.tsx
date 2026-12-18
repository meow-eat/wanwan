"use client";

import { useRouter } from "next/navigation";
import { type ChangeEventHandler, useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { copy } from "@/copy";
import { type GroupColor, groupColors } from "@/domain/enums";
import { errorMessage, fieldMessage } from "@/lib/api-client";
import { useApiForm } from "@/lib/use-api-form";
import { apiRoutes, routes } from "@/routes";

import { ColorPicker } from "./ColorPicker";

export type EditableGroup = { id: string; name: string; color: GroupColor; canRename: boolean };

function GroupNameField({
  error,
  value,
  onChange,
}: {
  error?: string;
  value: string;
  onChange: ChangeEventHandler<HTMLInputElement>;
}) {
  return (
    <FormField name="name" label={copy.groups.name} required error={error}>
      {(control) => (
        <Input
          {...control}
          placeholder={copy.groups.namePlaceholder}
          value={value}
          onChange={onChange}
        />
      )}
    </FormField>
  );
}

/** Saves the form: creates a group, or patches the given one, then refreshes the page data. */
function useGroupSave(group: EditableGroup | undefined, onSaved?: () => void) {
  const router = useRouter();
  return useApiForm<{ group: { id: string } }>({
    path: group ? apiRoutes.group(group.id) : apiRoutes.groups,
    method: group ? "PATCH" : "POST",
    onSuccess: (data) => {
      if (!group) router.replace(routes.group(data.group.id));
      router.refresh();
      onSaved?.();
    },
  });
}

const blankGroup = { name: "", color: groupColors[0], canRename: true };

/** Creates a group, or edits the given one. Members who are not the owner only pick a colour. */
export function GroupForm({ group, onSaved }: { group?: EditableGroup; onSaved?: () => void }) {
  const initial = group ?? blankGroup;
  const [name, setName] = useState(initial.name);
  const { onSubmit, error, busy } = useGroupSave(group, onSaved);
  const message = error ? errorMessage(error) : undefined;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-field">
      {message && <Alert>{message}</Alert>}
      {initial.canRename && (
        <GroupNameField
          error={fieldMessage(error, "name")}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      )}
      {!group && <p className="text-text-muted text-small">{copy.groups.friendsHint}</p>}
      <ColorPicker name="color" initial={initial.color} />
      <Button type="submit" disabled={busy}>
        {group ? copy.common.save : copy.groups.create}
      </Button>
    </form>
  );
}
