"use client";

import { LogOut } from "lucide-react";

import { copy } from "@/copy";
import { apiRoutes } from "@/routes";

import { GroupDangerAction } from "./GroupDangerAction";

type Props = { groupId: string; name: string; isOwner: boolean };

export function LeaveGroupButton({ groupId, name, isOwner }: Props) {
  const t = copy.groups;
  return (
    <GroupDangerAction
      icon={LogOut}
      title={t.leave}
      sheetTitle={t.leaveTitle(name)}
      confirmLabel={t.leave}
      cancelLabel={t.stay}
      path={apiRoutes.leaveGroup(groupId)}
      method="POST"
    >
      <p className="text-text-muted text-body">{isOwner ? t.leaveBodyOwner : t.leaveBody}</p>
    </GroupDangerAction>
  );
}
