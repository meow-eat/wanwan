import { redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { copy } from "@/copy";
import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import { requireUser } from "@/features/auth/server/current-user";
import { NicknameForm } from "@/features/duo/components/NicknameForm";
import { getMyPerson } from "@/features/duo/server/service";
import { routes } from "@/routes";

export const metadata = { title: copy.myPerson.nameTitle };

export default async function NicknamePage() {
  const user = await requireUser();
  const mine = await getMyPerson(getDb(), user.id, systemClock.now());
  if (mine.state !== "active") redirect(routes.addPerson);
  const { person } = mine;
  return (
    <Screen>
      <PageHeader title={copy.myPerson.nameTitle} back={routes.myPerson} close />
      <div className="px-page flex flex-1 flex-col gap-4 pb-8">
        <Card className="flex items-center gap-3 p-3.5">
          <Avatar name={person.nickname} seed={person.userId} />
          <span className="min-w-0 flex-1">
            <b className="text-card block truncate font-extrabold">{person.nickname}</b>
            <span className="text-text-muted text-small">{copy.myPerson.profileName}</span>
          </span>
        </Card>
        <NicknameForm groupId={mine.groupId} initial={person.privateName ?? ""} />
      </div>
    </Screen>
  );
}
