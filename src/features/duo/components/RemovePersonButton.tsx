"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";

import { Callout } from "@/components/ui/Callout";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { copy } from "@/copy";
import { unpairWord } from "@/copy/my-person";
import { GroupDangerAction } from "@/features/groups/components/GroupDangerAction";
import { apiRoutes } from "@/routes";

type Props = { groupId: string; name: string };

/** The word has to be typed: removing starts a countdown for the shared things. */
export function RemovePersonButton({ groupId, name }: Props) {
  const t = copy.myPerson;
  const [typed, setTyped] = useState("");

  return (
    <GroupDangerAction
      icon={LogOut}
      title={t.removeRow(name)}
      description={t.removeNote}
      sheetTitle={t.removeTitle(name)}
      mascot="sleeping"
      confirmLabel={t.remove(name)}
      cancelLabel={t.keep(name)}
      path={apiRoutes.group(groupId)}
      method="DELETE"
      // The button is only on when the typed text equals the word, so the word is what is sent.
      body={{ confirm: unpairWord }}
      canConfirm={typed.trim() === unpairWord}
      onClosed={() => setTyped("")}
    >
      <p className="text-text-muted text-body">{t.removeBody}</p>
      <Callout>{t.removeNotice(name)}</Callout>
      <FormField name="confirm-word" label={t.typeToConfirm}>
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
