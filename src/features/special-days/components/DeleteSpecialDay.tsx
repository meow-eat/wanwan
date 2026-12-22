"use client";

import { DeleteAction } from "@/components/ui/DeleteAction";
import { copy } from "@/copy";
import { apiRoutes, routes } from "@/routes";

export function DeleteSpecialDay({ id, name }: { id: string; name: string }) {
  const t = copy.specialDays;
  return (
    <DeleteAction
      label={t.delete}
      hint={t.deleteHint}
      path={apiRoutes.specialDay(id)}
      next={routes.specialDays}
      sheet={{
        title: t.deleteTitle(name),
        body: t.deleteBody,
        confirmLabel: t.delete,
        cancelLabel: t.keep,
      }}
    />
  );
}
