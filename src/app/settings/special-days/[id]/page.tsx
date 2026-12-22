import { notFound } from "next/navigation";

import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { requireUser } from "@/features/auth/server/current-user";
import { SpecialDayForm } from "@/features/special-days/components/SpecialDayForm";
import { loadSpecialDay } from "@/features/special-days/server/page-data";
import { AppError } from "@/lib/errors";

export const metadata = { title: copy.specialDays.title };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { day, today } = await loadSpecialDay(user, (await params).id).catch((error) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  return (
    <Screen>
      <SpecialDayForm existing={day} hasPerson={false} today={today} />
    </Screen>
  );
}
