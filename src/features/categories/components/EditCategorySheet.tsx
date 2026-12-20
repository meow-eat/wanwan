"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Sheet";
import { copy } from "@/copy";
import { type CategoryColor } from "@/domain/enums";
import { api, type ApiError, errorMessage, fieldMessage } from "@/lib/api-client";
import { useApiForm } from "@/lib/use-api-form";
import { apiRoutes } from "@/routes";

import { CategoryColorPicker } from "./CategoryColorPicker";

export type EditableCategory = {
  id: string;
  name: string;
  color: CategoryColor;
  /** ISO time the list was read; sent back so the server can refuse a stale save. */
  updatedAt: string;
};

type Props = { category: EditableCategory | null; onClose: () => void };

function EditForm({ category, onClose }: { category: EditableCategory; onClose: () => void }) {
  const router = useRouter();
  const t = copy.categories;
  const [color, setColor] = useState(category.color);
  const [name, setName] = useState(category.name);
  const [confirming, setConfirming] = useState(false);
  const [removeError, setRemoveError] = useState<ApiError | null>(null);
  const [removing, setRemoving] = useState(false);
  const { onSubmit, error, busy } = useApiForm({
    path: apiRoutes.category(category.id),
    method: "PATCH",
    extra: () => ({ name, color, updatedAt: category.updatedAt }),
    onSuccess: () => {
      onClose();
      router.refresh();
    },
  });

  async function remove() {
    setRemoving(true);
    const result = await api(apiRoutes.category(category.id), "DELETE");
    setRemoving(false);
    if (!result.ok) {
      setRemoveError(result.error);
      setConfirming(false);
      return;
    }
    onClose();
    router.refresh();
  }

  const failure = error ?? removeError;
  const shown = failure ? errorMessage(failure) : undefined;
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3.5" noValidate>
      {shown && <Alert>{shown}</Alert>}
      {/* Not called "name": the add form on the same page already uses that id. */}
      <FormField name="edit-name" label={t.name} required error={fieldMessage(error, "name")}>
        {(control) => (
          <Input
            {...control}
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="off"
          />
        )}
      </FormField>
      <CategoryColorPicker name="edit-color" value={color} onChange={setColor} />
      <Button type="submit" disabled={busy}>
        {copy.common.save}
      </Button>
      <Button variant="danger" onClick={() => setConfirming(true)}>
        {t.delete}
      </Button>
      <ConfirmSheet
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={remove}
        title={t.deleteTitle(category.name)}
        body={t.deleteBody}
        confirmLabel={t.delete}
        variant="dangerSolid"
        busy={removing}
      />
    </form>
  );
}

export function EditCategorySheet({ category, onClose }: Props) {
  return (
    <Sheet open={category !== null} onClose={onClose} title={copy.categories.edit}>
      {/* Mounted only while open, so it always starts from the saved values. */}
      {category && <EditForm key={category.updatedAt} category={category} onClose={onClose} />}
    </Sheet>
  );
}
