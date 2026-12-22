"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Alert } from "@/components/ui/Alert";
import { Button, buttonClass } from "@/components/ui/Button";
import { copy } from "@/copy";
import { api } from "@/lib/api-client";
import { useApiAction } from "@/lib/use-api-action";
import { apiRoutes, routes } from "@/routes";

export function ApplyActions({ planId, disabled }: { planId: string; disabled: boolean }) {
  const router = useRouter();
  const { run, busy, message } = useApiAction();

  const apply = () =>
    run(
      () => api(apiRoutes.applyPlan(planId), "POST"),
      () => {
        router.replace(routes.plan(planId));
        router.refresh();
      },
    );

  return (
    <div className="mt-auto flex flex-col gap-2.5 pt-4">
      {message && <Alert>{message}</Alert>}
      <Button disabled={disabled || busy} onClick={apply}>
        {copy.plans.apply}
      </Button>
      <Link
        href={routes.editPlan(planId)}
        className={buttonClass(disabled ? "primary" : "secondary")}
      >
        {copy.plans.keepEditing}
      </Link>
    </div>
  );
}
