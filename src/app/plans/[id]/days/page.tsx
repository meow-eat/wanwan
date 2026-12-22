import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { PlanDaysForm } from "@/features/plans/components/PlanDaysForm";
import { requireEditablePlan } from "@/features/plans/server/page-data";
import { routes } from "@/routes";

export const metadata = { title: copy.plans.planEachDay };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { plan } = await requireEditablePlan((await params).id);
  return (
    <Screen>
      <PageHeader title={plan.title} back={routes.editPlan(plan.id)} />
      <PlanDaysForm key={plan.updatedAt} plan={plan} />
    </Screen>
  );
}
