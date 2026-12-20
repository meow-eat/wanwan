"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { copy } from "@/copy";
import { type CategoryColor, categoryColors } from "@/domain/enums";
import { errorMessage, fieldMessage } from "@/lib/api-client";
import { useApiForm } from "@/lib/use-api-form";
import { apiRoutes } from "@/routes";

import { CategoryColorPicker } from "./CategoryColorPicker";

export function NewCategoryForm({ groupId }: { groupId?: string }) {
  const router = useRouter();
  const [color, setColor] = useState<CategoryColor>(categoryColors[0]);
  const { onSubmit, error, busy } = useApiForm({
    path: apiRoutes.categories,
    extra: () => ({ color, groupId }),
    onSuccess: (_data, form) => {
      form.reset();
      router.refresh();
    },
  });
  const t = copy.categories;
  const message = error ? errorMessage(error) : undefined;

  return (
    <Card className="mt-4 p-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-3.5" noValidate>
        <h2 className="text-card">{t.newTitle}</h2>
        {message && <Alert>{message}</Alert>}
        <FormField name="name" label={t.name} required error={fieldMessage(error, "name")}>
          {(control) => <Input {...control} placeholder={t.namePlaceholder} autoComplete="off" />}
        </FormField>
        <CategoryColorPicker name="new-color" value={color} onChange={setColor} />
        <Button type="submit" disabled={busy}>
          {t.add}
        </Button>
      </form>
    </Card>
  );
}
