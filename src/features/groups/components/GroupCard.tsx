import { Users } from "lucide-react";
import Link from "next/link";

import { Avatar } from "@/components/ui/Avatar";
import { Chip } from "@/components/ui/Chip";
import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";
import type { GroupColor } from "@/domain/enums";
import { avatarSrc } from "@/features/avatar/avatar-src";
import { cn } from "@/lib/cn";
import { routes } from "@/routes";

import { groupColorClass } from "./colors";

type Props = {
  id: string;
  name: string;
  color: GroupColor;
  memberCount: number;
  preview: { userId: string; nickname: string; avatarVersion: string | null }[];
};

export function GroupCard({ id, name, color, memberCount, preview }: Props) {
  const more = memberCount - preview.length;
  return (
    <Link
      href={routes.group(id)}
      className="rounded-card border-border bg-surface flex items-center gap-3 border p-3.5"
    >
      <span
        className={cn(
          "rounded-icon text-surface size-touch flex flex-none items-center justify-center",
          groupColorClass[color],
        )}
      >
        <Users size={iconSize.md} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <b className="text-card font-extrabold break-words">{name}</b>
          <Chip>{copy.groups.friendsChip}</Chip>
        </span>
        <span className="text-text-muted text-small block">{copy.groups.members(memberCount)}</span>
      </span>
      <span className="flex flex-none items-center -space-x-2">
        {preview.map((member) => (
          <Avatar
            key={member.userId}
            name={member.nickname}
            seed={member.userId}
            src={avatarSrc(member.userId, member.avatarVersion)}
          />
        ))}
        {more > 0 && (
          <span className="text-text-muted text-meta pl-3 font-extrabold">
            {copy.groups.moreMembers(more)}
          </span>
        )}
      </span>
    </Link>
  );
}
