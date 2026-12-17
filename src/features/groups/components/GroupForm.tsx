"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { copy } from "@/copy";
import { groupColors, type GroupColor } from "@/domain/enums";
import { errorMessage, fieldMessage } from "@/lib/api-client";
import { useApiForm } from "@/lib/use-api-form";
import { apiRoutes, routes } from "@/routes";
import { ColorPicker } from "./ColorPicker";

export type EditableGroup = { id: string; name: string; color: GroupColor; canRename: boolean };

/** Creates a group, or edits the given one. Members who are not the owner only pick a colour. */
export function GroupForm({ group, onSaved }: { group?: EditableGroup; onSaved?: () => void }) {
  const router = useRouter();
  const [name, setName] = useState(group?.name ?? "");
  const { onSubmit, error, busy } = useApiForm<{ group: { id: string } }>({
    path: group ? apiRoutes.group(group.id) : apiRoutes.groups,
    method: group ? "PATCH" : "POST",
    onSuccess: (data) => {
      if (!group) router.replace(routes.group(data.group.id));
      router.refresh();
      onSaved?.();
    },
  });
  const message = error ? errorMessage(error) : undefined;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-field">
      {message && <Alert>{message}</Alert>}
      {(group?.canRename ?? true) && (
        <FormField
          name="name"
          label={copy.groups.name}
          required
          error={fieldMessage(error, "name")}
        >
          {(control) => (
            <Input
              {...control}
              placeholder={copy.groups.namePlaceholder}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}
        </FormField>
      )}
      {!group && <p className="text-text-muted text-small">{copy.groups.friendsHint}</p>}
      <ColorPicker name="color" initial={group?.color ?? groupColors[0]} />
      <Button type="submit" disabled={busy}>
        {group ? copy.common.save : copy.groups.create}
      </Button>
    </form>
  );
}
