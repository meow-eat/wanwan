"use client";

import { DeleteAction } from "@/components/ui/DeleteAction";
import { copy } from "@/copy";
import { apiRoutes, routes } from "@/routes";

type Props = { id: string; title: string; frequency: string | null };

/** A repeating event goes as a whole series, and the sheet says so ("monthly"). */
export function DeleteEventSection({ id, title, frequency }: Props) {
  const t = copy.events;
  return (
    <DeleteAction
      label={t.delete}
      withIcon={false}
      path={apiRoutes.event(id)}
      next={routes.home}
      sheet={{
        title: t.deleteTitle(title),
        body: frequency ? t.deleteSeries(frequency) : t.deleteOne,
        confirmLabel: frequency ? t.deleteAll : t.deleteThis,
        cancelLabel: t.keep,
      }}
    />
  );
}
