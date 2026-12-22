import { Pencil } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { iconSize } from "@/components/ui/icon-size";
import { IconLink } from "@/components/ui/IconButton";
import { copy } from "@/copy";
import { PlanDetail } from "@/features/plans/components/PlanDetail";
import { requirePlanPage } from "@/features/plans/server/page-data";
import { routes } from "@/routes";

export const metadata = { title: copy.plans.title };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { plan } = await requirePlanPage((await params).id);
  return (
    <Screen>
      <PageHeader
        title={plan.title}
        back={routes.plans}
        action={
          plan.status === "active" ? (
            <IconLink href={routes.editPlan(plan.id)} label={copy.plans.editPlan}>
              <Pencil size={iconSize.sm} aria-hidden />
            </IconLink>
          ) : undefined
        }
      />
      <PlanDetail plan={plan} />
    </Screen>
  );
}
