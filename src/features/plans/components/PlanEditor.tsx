"use client";

import { useRouter } from "next/navigation";
import { type FormEvent } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { TextButton } from "@/components/ui/TextButton";
import { config } from "@/config";
import { copy } from "@/copy";
import type { PlainDate } from "@/domain/plain-date";
import { errorMessage, fieldMessage } from "@/lib/api-client";
import { routes } from "@/routes";

import { estimateTodos } from "../format";
import type { PlanDetailView } from "../server/view";
import { EditorDates } from "./EditorDates";
import { EditorDetail } from "./EditorDetail";
import { EditorTasks } from "./EditorTasks";
import { usePlanEditor } from "./use-plan-editor";

const FORM_ID = "plan-editor";

type Props = { existing?: PlanDetailView; today: PlainDate };

function Footer({
  busy,
  failed,
  onOnly,
  onCancel,
}: {
  busy: boolean;
  failed: boolean;
  onOnly: () => void;
  onCancel: () => void;
}) {
  const t = copy.plans;
  return (
    <div className="mt-auto flex flex-col gap-1 pt-4">
      <Button type="submit" form={FORM_ID} disabled={busy}>
        {failed ? t.tryAgain : t.preview}
      </Button>
      <TextButton onClick={failed ? onCancel : onOnly} disabled={busy}>
        {failed ? t.cancelChanges : t.saveOnly}
      </TextButton>
    </div>
  );
}

export function PlanEditor({ existing, today }: Props) {
  const router = useRouter();
  const t = copy.plans;
  const { draft, set, save, retryTo, error, busy } = usePlanEditor(existing, today);
  const filledDays = existing?.days.map((day) => day.date) ?? [];
  // A field error sits by its field; anything else is a banner, and the button offers a retry.
  const banner = error ? errorMessage(error) : undefined;
  const offline = error?.code === "NETWORK" || error?.code === "INTERNAL";

  function submit(event: FormEvent) {
    event.preventDefault();
    void save((offline && retryTo) || routes.planPreview);
  }

  return (
    // The task sheet has its own form, so it stays outside this one; the button points at it.
    <div className="px-page flex flex-1 flex-col gap-3.5 pb-6">
      <form id={FORM_ID} onSubmit={submit} className="flex flex-col gap-3.5" noValidate>
        {banner && <Alert>{offline ? t.saveFailed : banner}</Alert>}
        <FormField name="title" label={t.name} required error={fieldMessage(error, "title")}>
          {(control) => (
            <Input
              {...control}
              value={draft.title}
              onChange={(e) => set({ title: e.target.value })}
              placeholder={t.namePlaceholder}
              maxLength={config.plan.titleMax}
              autoComplete="off"
            />
          )}
        </FormField>
        <EditorDates
          draft={draft}
          today={today}
          set={set}
          error={error}
          estimate={estimateTodos({ ...draft, filledDays })}
        />
        <EditorDetail
          draft={draft}
          set={set}
          filledDays={filledDays}
          onPlanDays={() => void save(routes.planDays)}
          busy={busy}
        />
      </form>
      <EditorTasks draft={draft} today={today} onChange={(tasks) => set({ tasks })} />
      <Footer
        busy={busy}
        failed={offline}
        onOnly={() => void save(routes.plan)}
        onCancel={() => router.push(existing ? routes.plan(existing.id) : routes.plans)}
      />
    </div>
  );
}
