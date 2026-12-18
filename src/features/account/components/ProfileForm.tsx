"use client";

import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { SingleFieldForm } from "@/components/ui/SingleFieldForm";
import { copy } from "@/copy";
import { apiRoutes, routes } from "@/routes";

type Props = { nickname: string; username: string };

export function ProfileForm({ nickname, username }: Props) {
  return (
    <SingleFieldForm
      path={apiRoutes.me}
      leaveTo={routes.settings}
      name="nickname"
      label={copy.fields.nickname}
      hint={copy.profile.nicknameHint(nickname)}
      placeholder={copy.placeholders.nickname}
      initial={nickname}
      submitLabel={copy.common.save}
      required
    >
      <FormField name="username" label={copy.fields.username} hint={copy.profile.usernameHint}>
        {(control) => <Input {...control} value={username} readOnly />}
      </FormField>
    </SingleFieldForm>
  );
}
