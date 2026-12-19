import { redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import { requireUser } from "@/features/auth/server/current-user";
import { AddPersonPanel } from "@/features/duo/components/AddPersonPanel";
import { getMyPerson } from "@/features/duo/server/service";
import { routes } from "@/routes";

export const metadata = { title: copy.myPerson.addTitle };

export default async function AddPersonPage() {
  const user = await requireUser();
  if ((await getMyPerson(getDb(), user.id, systemClock.now())).state === "active")
    redirect(routes.myPerson);
  return (
    <Screen>
      <PageHeader title={copy.myPerson.addTitle} back={routes.groups} />
      <AddPersonPanel />
    </Screen>
  );
}
