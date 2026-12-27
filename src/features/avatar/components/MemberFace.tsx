import { Avatar } from "@/components/ui/Avatar";

import { avatarSrc } from "../avatar-src";

export type Member = { userId: string; nickname: string; avatarVersion: string | null };

export function MemberFace({ member, size }: { member: Member; size?: "sm" | "md" }) {
  return (
    <Avatar
      name={member.nickname}
      seed={member.userId}
      src={avatarSrc(member.userId, member.avatarVersion)}
      size={size}
    />
  );
}
