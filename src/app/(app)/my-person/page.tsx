import { Cake, Heart, History, Image as ImageIcon, Pencil } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/PageHeader";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { iconSize } from "@/components/ui/icon-size";
import { ListRow } from "@/components/ui/ListRow";
import { copy } from "@/copy";
import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import { formatDay } from "@/domain/timezone";
import { requireUser } from "@/features/auth/server/current-user";
import { RemovePersonButton } from "@/features/duo/components/RemovePersonButton";
import { getMyPerson } from "@/features/duo/server/service";
import { routes } from "@/routes";

export const metadata = { title: copy.myPerson.title };

export default async function MyPersonPage() {
  const user = await requireUser();
  const mine = await getMyPerson(getDb(), user.id, systemClock.now());
  if (mine.state !== "active") redirect(routes.addPerson);
  const { person } = mine;
  const t = copy.myPerson;

  return (
    <>
      <PageHeader title={t.title} back={routes.groups} />
      <div className="px-page flex flex-col gap-3 pb-6">
        <Card className="flex items-center gap-3.5 p-4">
          <span className="flex -space-x-3.5">
            <Avatar name={user.nickname} seed={user.id} />
            <Avatar name={person.displayName} seed={person.userId} />
          </span>
          <span className="min-w-0 flex-1">
            <b className="text-card block truncate font-extrabold">{person.displayName}</b>
            <span className="text-text-muted text-small">
              {t.since(formatDay(mine.since, user.timezone))}
            </span>
          </span>
          <Link
            href={routes.myPersonName}
            aria-label={t.editName}
            className="rounded-chip bg-surface-tint text-accent flex size-10 flex-none items-center justify-center"
          >
            <Pencil size={iconSize.sm} aria-hidden />
          </Link>
        </Card>
        <Card>
          <ListRow icon={Heart} title={t.wishlist} description={t.wishlistBody} soon />
          <ListRow
            icon={Cake}
            title={t.specialDays}
            description={t.specialDaysBody}
            href={routes.specialDays}
          />
          <ListRow icon={History} title={t.history} description={t.historyBody} soon />
          <ListRow icon={ImageIcon} title={t.memories} description={t.memoriesBody} soon />
          <RemovePersonButton groupId={mine.groupId} name={person.displayName} />
        </Card>
        <p className="text-text-muted text-small text-center">{t.limitNote}</p>
      </div>
    </>
  );
}
