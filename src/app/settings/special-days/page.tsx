import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Mascot } from "@/components/ui/Mascot";
import { copy } from "@/copy";
import { requireUser } from "@/features/auth/server/current-user";
import { SpecialDayList } from "@/features/special-days/components/SpecialDayList";
import { loadSpecialDayList } from "@/features/special-days/server/page-data";
import { routes } from "@/routes";

export const metadata = { title: copy.specialDays.title };

export default async function Page() {
  const user = await requireUser();
  const days = await loadSpecialDayList(user);
  const t = copy.specialDays;
  return (
    <Screen>
      <PageHeader
        title={t.title}
        back={routes.settings}
        // With nothing to list, the picture moves to the middle of the empty state instead.
        action={days.length > 0 ? <Mascot name="duo" size="heading" /> : undefined}
      />
      {days.length === 0 ? (
        <EmptyState mascot="duo" title={t.empty} body={t.emptyBody}>
          <Link href={routes.newSpecialDay} className={buttonClass()}>
            {t.add}
          </Link>
        </EmptyState>
      ) : (
        <div className="px-page flex flex-1 flex-col gap-4 pb-8">
          <SpecialDayList days={days} />
          <Link href={routes.newSpecialDay} className={buttonClass("primary", "mt-auto")}>
            {t.add}
          </Link>
        </div>
      )}
    </Screen>
  );
}
