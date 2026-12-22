"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { CheckboxCard } from "@/components/ui/CheckboxCard";
import { Sheet } from "@/components/ui/Sheet";
import { TextButton } from "@/components/ui/TextButton";
import { copy } from "@/copy";
import { api } from "@/lib/api-client";
import { useApiAction } from "@/lib/use-api-action";
import { apiRoutes, routes } from "@/routes";

type Props = { planId: string; upcoming: number };

export function DeletePlan({ planId, upcoming }: Props) {
  const t = copy.plans;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [alsoDelete, setAlsoDelete] = useState(true);
  const { run, busy, message } = useApiAction();

  const remove = () =>
    run(
      () => api(apiRoutes.deletePlan(planId, !alsoDelete), "DELETE"),
      () => {
        router.replace(routes.plans);
        router.refresh();
      },
    );

  return (
    <>
      <TextButton tone="danger" onClick={() => setOpen(true)}>
        {t.delete}
      </TextButton>
      <Sheet open={open} onClose={() => setOpen(false)} title={t.deleteTitle}>
        <p className="text-text-muted text-body mb-3">{t.deleteBody}</p>
        {upcoming > 0 && (
          <div className="mb-3">
            <CheckboxCard
              checked={alsoDelete}
              onChange={setAlsoDelete}
              title={t.alsoDelete}
              hint={t.alsoDeleteHint(upcoming)}
            />
          </div>
        )}
        <div className="flex flex-col gap-2.5">
          {message && <Alert>{message}</Alert>}
          <Button variant="dangerSolid" onClick={remove} disabled={busy}>
            {t.delete}
          </Button>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            {t.keep}
          </Button>
        </div>
      </Sheet>
    </>
  );
}
