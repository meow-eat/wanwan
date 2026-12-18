import { UserPlus } from "lucide-react";
import Link from "next/link";

import { Avatar } from "@/components/ui/Avatar";
import { buttonClass } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { iconSize } from "@/components/ui/icon-size";
import { config } from "@/config";
import { copy } from "@/copy";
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
            const notes = [
              member.userId === user.id && copy.groups.you,
              member.role === "owner" && copy.groups.owner,
            ].filter(Boolean);
            return (
              <li
                key={member.userId}
                className="border-divider flex items-center gap-3 px-3.5 py-2.5 not-first:border-t"
              >
                <Avatar name={member.nickname} seed={member.userId} />
                <span className="min-w-0 flex-1">
                  <b className="text-row block font-bold break-words">{member.nickname}</b>
                  {notes.length > 0 && (
                    <span className="text-text-muted text-meta block">{notes.join(" · ")}</span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </Card>
      {group.role === "owner" && group.kind === "friends" && (
        <Link href={routes.groupInvite(group.id)} className={buttonClass("secondary", "mt-3")}>
          <UserPlus size={iconSize.sm} aria-hidden />
          {copy.groups.invitePeople}
        </Link>
      )}
    </div>
  );
}
