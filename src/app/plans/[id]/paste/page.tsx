import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { PasteForm } from "@/features/plans/components/PasteForm";
import { requireEditablePlan } from "@/features/plans/server/page-data";
import { routes } from "@/routes";

export const metadata = { title: copy.plans.paste };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { plan } = await requireEditablePlan((await params).id);
  return (
    <Screen>
      <PageHeader title={copy.plans.paste} back={routes.planDays(plan.id)} />
      <PasteForm key={plan.updatedAt} plan={plan} />
    </Screen>
  );
}
