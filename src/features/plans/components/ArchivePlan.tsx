"use client";

import { useRouter } from "next/navigation";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { copy } from "@/copy";
import { api } from "@/lib/api-client";
import { useApiAction } from "@/lib/use-api-action";
import { apiRoutes, routes } from "@/routes";

export function ArchivePlan({ planId, updatedAt }: { planId: string; updatedAt: string }) {
  const router = useRouter();
  const { run, busy, message } = useApiAction();

  const archive = () =>
    run(
      () => api(apiRoutes.plan(planId), "PATCH", { status: "archived", updatedAt }),
      () => {
        router.replace(routes.plans);
        router.refresh();
      },
    );

  return (
    <div className="flex flex-col gap-2 text-center">
      <p className="text-text-muted text-meta">{copy.plans.archiveNote}</p>
      {message && <Alert>{message}</Alert>}
      <Button variant="secondary" onClick={archive} disabled={busy}>
        {copy.plans.archive}
      </Button>
    </div>
  );
}
