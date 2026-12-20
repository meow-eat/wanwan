import { Tag, UserPlus } from "lucide-react";
import Link from "next/link";

import { Avatar } from "@/components/ui/Avatar";
import { buttonClass } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { iconSize } from "@/components/ui/icon-size";
import { ListRow } from "@/components/ui/ListRow";
import { config } from "@/config";
import { copy } from "@/copy";
import { avatarSrc } from "@/features/avatar/avatar-src";
import { DeleteGroupButton } from "@/features/groups/components/DeleteGroupButton";
import { LeaveGroupButton } from "@/features/groups/components/LeaveGroupButton";
import { requireGroup } from "@/features/groups/server/current";
import { routes } from "@/routes";

export const metadata = { title: copy.groups.membersTab };

export default async function MembersPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, group } = await requireGroup((await params).id);
  return (
    <div className="px-page pb-4">
      <SectionTitle>
        {copy.groups.peopleCount(group.memberCount, config.group.maxMembers)}
      </SectionTitle>
      <Card>
        <ul>
          {group.members.map((member) => {
            return (
              <li
                key={member.userId}
                className="border-divider flex items-center gap-3 px-3.5 py-2.5 not-first:border-t"
              >
                <Avatar
                  name={member.nickname}
                  seed={member.userId}
                  src={avatarSrc(member.userId, member.avatarVersion)}
                />
                <span className="min-w-0 flex-1">
                  <b className="text-row block font-bold break-words">{member.nickname}</b>
                  {member.userId === user.id && (
                    <span className="text-text-muted text-meta block">{copy.groups.you}</span>
                  )}
                </span>
                {member.role === "owner" && <Chip>{copy.groups.owner}</Chip>}
              </li>
            );
          })}
        </ul>
      </Card>
      <Card className="mt-3">
        <ListRow icon={Tag} title={copy.categories.title} href={routes.groupCategories(group.id)} />
      </Card>
      {group.status === "active" && group.role === "owner" && group.kind === "friends" && (
        <Link href={routes.groupInvite(group.id)} className={buttonClass("tint", "mt-3")}>
          <UserPlus size={iconSize.sm} aria-hidden />
          {copy.groups.invitePeople}
        </Link>
      )}
      {group.status === "active" && (
        <>
          <SectionTitle>{copy.groups.settingsTitle}</SectionTitle>
          <Card>
            <LeaveGroupButton
              groupId={group.id}
              name={group.name}
              isOwner={group.role === "owner"}
            />
            {group.role === "owner" && (
              <DeleteGroupButton
                groupId={group.id}
                name={group.name}
                memberCount={group.memberCount}
              />
            )}
          </Card>
        </>
      )}
    </div>
  );
}
