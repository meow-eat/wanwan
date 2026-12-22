"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { PlainDate } from "@/domain/plain-date";
import { api } from "@/lib/api-client";
import { useApiAction } from "@/lib/use-api-action";
import { apiRoutes } from "@/routes";

import type { PlanDetailView } from "../server/view";
import { draftOf, type PlanDraft, planPayload } from "./draft";

/**
 * The editor's state and save. Every way out saves first, because the next screen (days, preview)
 * reads the plan from the server.
 */
export function usePlanEditor(existing: PlanDetailView | undefined, today: PlainDate) {
  const router = useRouter();
  const [draft, setDraft] = useState<PlanDraft>(() => draftOf(existing, today));
  const { run, busy, error } = useApiAction();
  const set = (changes: Partial<PlanDraft>) => setDraft((current) => ({ ...current, ...changes }));

  // Where the last save was heading, so that "Try again" repeats it.
  const [target, setTarget] = useState<{ to: (id: string) => string }>();

  async function save(then: (id: string) => string) {
    setTarget({ to: then });
    const body = { ...planPayload(draft), updatedAt: existing?.updatedAt };
    await run(
      () =>
        api<{ plan: PlanDetailView }>(
          existing ? apiRoutes.plan(existing.id) : apiRoutes.plans,
          existing ? "PATCH" : "POST",
          body,
        ),
      ({ plan }) => {
        router.push(then(plan.id));
        router.refresh();
      },
    );
  }

  return { draft, set, save, retryTo: target?.to, error, busy };
}
