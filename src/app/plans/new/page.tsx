import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { systemClock } from "@/domain/clock";
import { plainDateIn } from "@/domain/zoned-time";
import { requireUser } from "@/features/auth/server/current-user";
import { PlanEditor } from "@/features/plans/components/PlanEditor";
import { routes } from "@/routes";

export const metadata = { title: copy.plans.newPlan };

export default async function Page() {
  const user = await requireUser();
  return (
    <Screen>
      <PageHeader title={copy.plans.newPlan} back={routes.plans} close />
      <PlanEditor today={plainDateIn(systemClock.now(), user.timezone)} />
    </Screen>
  );
}
