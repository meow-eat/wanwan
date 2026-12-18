"use client";

import { SingleFieldForm } from "@/components/ui/SingleFieldForm";
import { copy } from "@/copy";
import { apiRoutes, routes } from "@/routes";

export function ProfileForm({ nickname }: { nickname: string }) {
  return (
    <SingleFieldForm
      path={apiRoutes.me}
      leaveTo={routes.settings}
      name="nickname"
      label={copy.fields.nickname}
      hint={copy.fields.nicknameHint}
      placeholder={copy.placeholders.nickname}
      initial={nickname}
      submitLabel={copy.common.save}
      required
    />
  );
}
