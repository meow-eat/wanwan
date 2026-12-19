"use client";

import { SingleFieldForm } from "@/components/ui/SingleFieldForm";
import { copy } from "@/copy";
import { apiRoutes, routes } from "@/routes";

/** Saves the private name on the caller's own row. Empty puts the profile name back. */
export function NicknameForm({ groupId, initial }: { groupId: string; initial: string }) {
  return (
    <SingleFieldForm
      path={apiRoutes.group(groupId)}
      leaveTo={routes.myPerson}
      name="partnerNickname"
      label={copy.myPerson.nameLabel}
      hint={copy.myPerson.nameHint}
      placeholder={copy.myPerson.namePlaceholder}
      initial={initial}
      submitLabel={copy.myPerson.saveName}
    />
  );
}
