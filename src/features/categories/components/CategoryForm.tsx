"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { FormField } from "@/components/ui/FormField";
import { iconSize } from "@/components/ui/icon-size";
import { Input } from "@/components/ui/Input";
import { copy } from "@/copy";
import { type CategoryColor, categoryColors } from "@/domain/enums";
import { api, type ApiError, errorMessage, fieldMessage } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { useApiForm } from "@/lib/use-api-form";
import { apiRoutes, routes } from "@/routes";

import { usageLine, usageSentence } from "../usage";
import { categoryStyle } from "./category-style";
import { CategoryColorPicker } from "./CategoryColorPicker";

export type FormCategory = {
  id: string;
  name: string;
  color: CategoryColor;
  /** ISO time the page was read; sent back so the server can refuse a stale save. */
  updatedAt: string;
  wishCount: number;
  eventCount: number;
};

type Props = {
  /** Missing means a new category. */
  category?: FormCategory;
  /** Missing means the person's own categories. */
  groupId?: string;
};

/** What a new category starts as, so the form has one code path for both modes. */
const blankCategory = { name: "", color: categoryColors[0] } as const;

function Preview({ name, color }: { name: string; color: CategoryColor }) {
  const { chip, icon: Icon } = categoryStyle[color];
  return (
    <span
      className={cn(
        "rounded-chip text-body inline-flex max-w-full items-center gap-2 self-center px-4 py-2 font-extrabold",
        chip,
      )}
    >
      <Icon size={iconSize.sm} aria-hidden className="flex-none" />
      <span className="truncate">{name.trim() || copy.categories.newTitle}</span>
    </span>
  );
}

function UsedBy({ category }: { category: FormCategory }) {
  return (
    <div className="border-divider flex items-baseline justify-between border-t pt-3.5">
      <span className="text-text-muted text-body">{copy.categories.usedBy}</span>
      <span className="text-body font-extrabold">{usageLine(category)}</span>
    </div>
  );
}

function DeleteSection({ category, back }: { category: FormCategory; back: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const used = usageSentence(category);

  async function remove() {
    setBusy(true);
    const result = await api(apiRoutes.category(category.id), "DELETE");
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      setOpen(false);
      return;
    }
    router.push(back);
    router.refresh();
  }

  const message = error ? errorMessage(error) : undefined;
  return (
    <div className="flex flex-col items-center gap-1.5 pt-2 text-center">
      {message && <Alert>{message}</Alert>}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-danger min-h-touch text-body flex items-center gap-2 font-extrabold"
      >
        <Trash2 size={iconSize.sm} aria-hidden />
        {copy.categories.delete}
      </button>
      <p className="text-text-muted text-small">{copy.categories.deleteHint(used)}</p>
      <ConfirmSheet
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={remove}
        title={copy.categories.deleteTitle(category.name)}
        body={copy.categories.deleteBody(used)}
        confirmLabel={copy.categories.delete}
        cancelLabel={copy.categories.keep}
        variant="dangerSolid"
        busy={busy}
      />
    </div>
  );
}

/** One form for a new category and for editing one, as the design has a single screen. */
export function CategoryForm({ category, groupId }: Props) {
  const router = useRouter();
  const t = copy.categories;
  const back = groupId ? routes.groupCategories(groupId) : routes.categories;
  const start = category ?? blankCategory;
  const [name, setName] = useState(start.name);
  const [color, setColor] = useState(start.color);
  const { onSubmit, error, busy } = useApiForm({
    path: category ? apiRoutes.category(category.id) : apiRoutes.categories,
    method: category ? "PATCH" : "POST",
    extra: () => ({ name, color, updatedAt: category?.updatedAt, groupId }),
    onSuccess: () => {
      router.push(back);
      router.refresh();
    },
  });
  const message = error ? errorMessage(error) : undefined;

  return (
    <div className="px-page flex flex-1 flex-col gap-4 pb-8">
      <Preview name={name} color={color} />
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        {message && <Alert>{message}</Alert>}
        <Card className="flex flex-col gap-4 p-4">
          <FormField name="name" label={t.name} required error={fieldMessage(error, "name")}>
            {(control) => (
              <Input
                {...control}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={t.namePlaceholder}
                autoComplete="off"
              />
            )}
          </FormField>
          <CategoryColorPicker name="color" value={color} onChange={setColor} />
          {category && <UsedBy category={category} />}
        </Card>
        <Button type="submit" disabled={busy}>
          {category ? t.saveChanges : t.add}
        </Button>
      </form>
      {category && <DeleteSection category={category} back={back} />}
    </div>
  );
}
