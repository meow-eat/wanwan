import { copy } from "@/copy";

import { type Member, MemberFace } from "./MemberFace";

/** People under each other with their faces, as the sheets that answer "who?" show them. */
export function MemberList({ members, userId }: { members: Member[]; userId: string }) {
  return (
    <ul className="flex flex-col gap-2">
      {members.map((member) => (
        <li key={member.userId} className="flex items-center gap-3">
          <MemberFace member={member} />
          <span className="text-body min-w-0 font-bold break-words">
            {member.nickname}
            {member.userId === userId && ` (${copy.groups.you})`}
          </span>
        </li>
      ))}
    </ul>
  );
}
