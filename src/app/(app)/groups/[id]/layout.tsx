import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/layout/PageHeader";
import { systemClock } from "@/domain/clock";
import { daysLeft } from "@/domain/days";
import { formatDay } from "@/domain/timezone";
import { ArchivedBanner } from "@/features/groups/components/ArchivedBanner";
import { ArchivedFootnote } from "@/features/groups/components/ArchivedFootnote";
import { EditGroupButton } from "@/features/groups/components/EditGroupButton";
import { GroupTabs } from "@/features/groups/components/GroupTabs";
import { requireGroup } from "@/features/groups/server/current";
import { routes } from "@/routes";

type Props = { params: Promise<{ id: string }>; children: ReactNode };

export default async function GroupLayout({ params, children }: Props) {
  const { user, group } = await requireGroup((await params).id);
  // A duo has its own pages; the friends tabs do not fit it.
  if (group.kind === "duo") redirect(routes.myPerson);
  return (
    <>
      <PageHeader
        title={group.name}
        back={routes.groups}
        action={
          group.status === "active" ? (
            <EditGroupButton
              group={{
                id: group.id,
                name: group.name,
                color: group.color,
                updatedAt: group.updatedAt.toISOString(),
                canRename: group.role === "owner",
              }}
            />
          ) : undefined
        }
      />
      {group.status === "archived" && group.purgeAfter && (
        <ArchivedBanner
          groupId={group.id}
          isOwner={group.role === "owner"}
          until={formatDay(group.purgeAfter, user.timezone)}
          daysLeft={daysLeft(group.purgeAfter, systemClock.now())}
        />
      )}
      <GroupTabs groupId={group.id} />
      {children}
      {group.status === "archived" && <ArchivedFootnote />}
    </>
  );
}
