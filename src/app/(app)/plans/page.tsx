import { Plus } from "lucide-react";
import Link from "next/link";

import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { iconSize } from "@/components/ui/icon-size";
import { IconLink } from "@/components/ui/IconButton";
import { copy } from "@/copy";
import { ActivePlans, ArchivedPlans } from "@/features/plans/components/PlanList";
import { loadPlanList } from "@/features/plans/server/page-data";
import { routes } from "@/routes";

export const metadata = { title: copy.plans.title };

type Props = { searchParams: Promise<{ cursor?: string }> };

export default async function Page({ searchParams }: Props) {
  const list = await loadPlanList((await searchParams).cursor);
  const t = copy.plans;
  const empty = list.active.length === 0 && list.archivedCount === 0;
  return (
    <>
      <header className="px-page flex items-start justify-between gap-2.5 pt-4 pb-3">
        <div>
          <h1 className="text-title">{t.title}</h1>
          <p className="text-text-muted text-body">{t.subtitle}</p>
        </div>
        <IconLink href={routes.newPlan} label={t.newPlan}>
          <Plus size={iconSize.lg} aria-hidden />
        </IconLink>
      </header>
      {empty ? (
        <EmptyState heading="h2" mascot="reading" title={t.emptyTitle} body={t.emptyBody}>
          <Link href={routes.newPlan} className={buttonClass()}>
            {t.newPlan}
          </Link>
        </EmptyState>
      ) : (
        <div className="px-page flex flex-col gap-2 pb-6">
          <ActivePlans plans={list.active} today={list.today} />
          <ArchivedPlans
            plans={list.archived}
            count={list.archivedCount}
            nextCursor={list.nextCursor}
          />
        </div>
      )}
    </>
  );
}
