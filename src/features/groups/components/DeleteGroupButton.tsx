"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { ListRow } from "@/components/ui/ListRow";
import { Sheet } from "@/components/ui/Sheet";
import { config } from "@/config";
import { copy } from "@/copy";
import { errorMessage } from "@/lib/api-client";
import { apiRoutes, routes } from "@/routes";

import { useGroupRequest } from "../hooks/use-group-request";

const typeHintId = "confirm-name-hint";

type Props = { groupId: string; name: string; memberCount: number };

/** Typing the name is the guard against deleting by accident (spec: Leaving groups). */
export function DeleteGroupButton({ groupId, name, memberCount }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const { run, busy, error, clearError } = useGroupRequest(apiRoutes.group(groupId), "DELETE", {
    leavesPage: true,
  });
  const message = error ? errorMessage(error) : undefined;
  const close = () => {
    clearError();
    setTyped("");
    setOpen(false);
  };

  return (
    <>
      <ListRow
        danger
        chevron
        icon={Trash2}
        title={copy.groups.delete}
        description={copy.groups.deleteHint}
        onClick={() => setOpen(true)}
      />
      <Sheet open={open} onClose={close} title={copy.groups.deleteTitle(name)}>
        <div className="flex flex-col gap-2.5">
          <p className="text-text-muted text-body">
            {copy.groups.deleteBody(memberCount, config.group.archiveDays)}
          </p>
          <p id={typeHintId} className="text-text-muted text-body">
            {copy.groups.deleteTypeBefore}
            <b className="text-text font-extrabold break-words">{name}</b>
            {copy.groups.deleteTypeAfter}
          </p>
          <FormField
            name="confirm-name"
            label={copy.groups.deleteTypeLabel}
            describedBy={typeHintId}
          >
            {(control) => (
              <Input
                {...control}
                autoComplete="off"
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
              />
            )}
          </FormField>
          {message && <Alert>{message}</Alert>}
          <Button
            variant="dangerSolid"
            disabled={busy || typed.trim() !== name}
            onClick={() => run(() => router.replace(routes.groups))}
          >
            {copy.groups.delete}
          </Button>
          <Button variant="secondary" onClick={close}>
            {copy.groups.keep}
          </Button>
        </div>
      </Sheet>
    </>
  );
}
