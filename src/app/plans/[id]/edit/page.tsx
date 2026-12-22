import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { PlanEditor } from "@/features/plans/components/PlanEditor";
import { requireEditablePlan } from "@/features/plans/server/page-data";
import { routes } from "@/routes";

export const metadata = { title: copy.plans.editPlan };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { plan } = await requireEditablePlan((await params).id);
  return (
    <Screen>
      <PageHeader title={copy.plans.editPlan} back={routes.plan(plan.id)} />
      <PlanEditor key={plan.updatedAt} existing={plan} today={plan.today} />
    </Screen>
  );
}
