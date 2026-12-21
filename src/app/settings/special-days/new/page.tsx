import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { requireUser } from "@/features/auth/server/current-user";
import { SpecialDayForm } from "@/features/special-days/components/SpecialDayForm";
import { loadSpecialDayForm } from "@/features/special-days/server/page-data";

export const metadata = { title: copy.specialDays.newTitle.birthday };

export default async function Page() {
  const user = await requireUser();
  const { hasPerson, today } = await loadSpecialDayForm(user);
  return (
    <Screen>
      <SpecialDayForm hasPerson={hasPerson} today={today} />
    </Screen>
  );
}
