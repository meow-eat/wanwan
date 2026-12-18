"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";

import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { config } from "@/config";
import { copy } from "@/copy";
import { apiRoutes } from "@/routes";

import { GroupDangerAction } from "./GroupDangerAction";

const typeHintId = "confirm-name-hint";

type Props = { groupId: string; name: string; memberCount: number };

/** Typing the name is the guard against deleting by accident (spec: Leaving groups). */
export function DeleteGroupButton({ groupId, name, memberCount }: Props) {
  const t = copy.groups;
  const [typed, setTyped] = useState("");

  return (
    <GroupDangerAction
      icon={Trash2}
      title={t.delete}
      description={t.deleteHint}
      sheetTitle={t.deleteTitle(name)}
      confirmLabel={t.delete}
      cancelLabel={t.keep}
      path={apiRoutes.group(groupId)}
      method="DELETE"
      // Exactly as shown: the name is case and space sensitive, as the hint says.
      canConfirm={typed === name}
      onClosed={() => setTyped("")}
    >
      <p className="text-text-muted text-body">
        {t.deleteBody(memberCount, config.group.archiveDays)}
      </p>
      <p id={typeHintId} className="text-text-muted text-body">
        {t.deleteTypeBefore}
        <b className="text-text font-extrabold break-words">{name}</b>
        {t.deleteTypeAfter}
      </p>
      <FormField name="confirm-name" label={t.deleteTypeLabel} describedBy={typeHintId}>
        {(control) => (
          <Input
            {...control}
            autoComplete="off"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
        )}
      </FormField>
    </GroupDangerAction>
  );
}
