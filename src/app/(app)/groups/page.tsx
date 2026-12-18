import { Plus, QrCode } from "lucide-react";
import Link from "next/link";

import { buttonClass } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { iconSize } from "@/components/ui/icon-size";
import { IconLink } from "@/components/ui/IconButton";
import { ListRow } from "@/components/ui/ListRow";
import { copy } from "@/copy";
import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import { requireUser } from "@/features/auth/server/current-user";
import { MyPersonCard } from "@/features/duo/components/MyPersonCard";
import { getMyPerson } from "@/features/duo/server/service";
import { GroupCard } from "@/features/groups/components/GroupCard";
import { listGroups } from "@/features/groups/server/service";
import { routes } from "@/routes";

export const metadata = { title: copy.tabs.groups.title };

export default async function GroupsPage() {
  const user = await requireUser();

  const { groups } = await listGroups(getDb(), user.id, systemClock.now());
  const myPerson = await getMyPerson(getDb(), user.id, systemClock.now());
  const friends = groups.filter((group) => group.kind === "friends");

  return (
    <div className="px-page flex flex-col pb-4">
      <header className="flex items-center justify-between gap-2.5 pt-8">
        <div>
          <h1 className="text-title">{copy.tabs.groups.title}</h1>
          <p className="text-text-muted text-small">{copy.groups.count(friends.length)}</p>
        </div>
        <IconLink href={routes.newGroup} label={copy.tabs.newGroup}>
          <Plus size={iconSize.lg} aria-hidden />
        </IconLink>
      </header>

      <SectionTitle>{copy.groups.person}</SectionTitle>
      <MyPersonCard mine={myPerson} />

      <SectionTitle>{copy.groups.friends}</SectionTitle>
      {friends.length === 0 ? (
        <EmptyState
          heading="h2"
          mascot="friends"
          title={copy.groups.emptyTitle}
          body={copy.groups.emptyBody}
        >
          <Link href={routes.newGroup} className={buttonClass()}>
            {copy.tabs.newGroup}
          </Link>
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {friends.map((group) => (
            <li key={group.id}>
              <GroupCard {...group} />
            </li>
          ))}
        </ul>
      )}

      <Card className="mt-2.5">
        <ListRow icon={QrCode} title={copy.groups.join} description={copy.groups.joinBody} soon />
      </Card>
    </div>
  );
}
