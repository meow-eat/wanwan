import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { PlanPreview } from "@/features/plans/components/PlanPreview";
import { loadPreview } from "@/features/plans/server/page-data";
import { routes } from "@/routes";

export const metadata = { title: copy.plans.preview };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { plan, preview, today } = await loadPreview((await params).id);
  return (
    <Screen>
      <PageHeader title={copy.plans.preview} back={routes.editPlan(plan.id)} />
      <PlanPreview plan={plan} preview={preview} today={today} />
    </Screen>
  );
}
