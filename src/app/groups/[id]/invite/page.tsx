import { redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { EmptyState } from "@/components/ui/EmptyState";
import { config } from "@/config";
import { copy } from "@/copy";
import { authDeps } from "@/features/auth/server/deps";
import { requireGroup } from "@/features/groups/server/current";
import { InvitePanel } from "@/features/invites/components/InvitePanel";
import { listInvites } from "@/features/invites/server/service";
import { routes } from "@/routes";

export const metadata = { title: copy.invite.title };

export default async function InvitePage({ params }: { params: Promise<{ id: string }> }) {
  const { user, group } = await requireGroup((await params).id);
  if (group.kind === "duo") redirect(routes.addPerson);
  const back = routes.groupMembers(group.id);

  const blocked =
    group.status === "archived"
      ? copy.invite.archived
      : group.role !== "owner"
        ? copy.invite.ownerOnly
        : null;
  if (blocked) {
    return (
      <Screen>
        <PageHeader title={copy.invite.title} back={back} />
        <EmptyState mascot="oops" title={copy.invite.title} body={blocked} heading="h2" />
      </Screen>
    );
  }
  const invites = await listInvites(authDeps(), user.id, group.id);
  return (
    <Screen>
      <PageHeader title={copy.invite.title} back={back} />
      <InvitePanel
        groupId={group.id}
        groupName={group.name}
        spotsLeft={config.group.maxMembers - group.memberCount}
        invites={invites.map((invite) => ({
          id: invite.id,
          expiresAt: invite.expiresAt?.toISOString() ?? null,
          usedCount: invite.usedCount,
        }))}
      />
    </Screen>
  );
}
