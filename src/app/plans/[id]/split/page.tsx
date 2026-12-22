import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { SplitForm } from "@/features/plans/components/SplitForm";
import { requireEditablePlan } from "@/features/plans/server/page-data";
import { routes } from "@/routes";

export const metadata = { title: copy.plans.split };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { plan } = await requireEditablePlan((await params).id);
  return (
    <Screen>
      <PageHeader title={copy.plans.split} back={routes.planDays(plan.id)} close />
      <SplitForm key={plan.updatedAt} plan={plan} />
    </Screen>
  );
}
