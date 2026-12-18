"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ListRow } from "@/components/ui/ListRow";
import { Sheet } from "@/components/ui/Sheet";
import { copy } from "@/copy";
import { errorMessage } from "@/lib/api-client";
import { apiRoutes, routes } from "@/routes";

import { useGroupRequest } from "../hooks/use-group-request";

type Props = { groupId: string; name: string; isOwner: boolean };

export function LeaveGroupButton({ groupId, name, isOwner }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { run, busy, error, clearError } = useGroupRequest(apiRoutes.leaveGroup(groupId), "POST", {
    leavesPage: true,
  });
  const message = error ? errorMessage(error) : undefined;
  const close = () => {
    clearError();
    setOpen(false);
  };

  return (
    <>
      <ListRow
        danger
        chevron
        icon={LogOut}
        title={copy.groups.leave}
        onClick={() => setOpen(true)}
      />
      <Sheet open={open} onClose={close} title={copy.groups.leaveTitle(name)}>
        <div className="flex flex-col gap-2.5">
          <p className="text-text-muted text-body">
            {isOwner ? copy.groups.leaveBodyOwner : copy.groups.leaveBody}
          </p>
          {message && <Alert>{message}</Alert>}
          <Button
            variant="dangerSolid"
            disabled={busy}
            onClick={() => run(() => router.replace(routes.groups))}
          >
            {copy.groups.leave}
          </Button>
          <Button variant="secondary" onClick={close}>
            {copy.groups.stay}
          </Button>
        </div>
      </Sheet>
    </>
  );
}
