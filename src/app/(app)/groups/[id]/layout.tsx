import type { ReactNode } from "react";

import { PageHeader } from "@/components/layout/PageHeader";
import { EditGroupButton } from "@/features/groups/components/EditGroupButton";
import { GroupTabs } from "@/features/groups/components/GroupTabs";
import { requireGroup } from "@/features/groups/server/current";
import { routes } from "@/routes";

type Props = { params: Promise<{ id: string }>; children: ReactNode };

export default async function GroupLayout({ params, children }: Props) {
  const { group } = await requireGroup((await params).id);
  return (
    <>
      <PageHeader
        title={group.name}
        back={routes.groups}
        action={
          <EditGroupButton
            group={{
              id: group.id,
              name: group.name,
              color: group.color,
              updatedAt: group.updatedAt.toISOString(),
              canRename: group.role === "owner",
            }}
          />
        }
      />
      <GroupTabs groupId={group.id} />
      {children}
    </>
  );
}
