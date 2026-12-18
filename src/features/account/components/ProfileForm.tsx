"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { copy } from "@/copy";
import { errorMessage, fieldMessage } from "@/lib/api-client";
import { useApiForm } from "@/lib/use-api-form";
import { apiRoutes, routes } from "@/routes";

export function ProfileForm({ nickname }: { nickname: string }) {
  const router = useRouter();
  const [value, setValue] = useState(nickname);
  const { onSubmit, error, busy } = useApiForm({
    path: apiRoutes.me,
    method: "PATCH",
    onSuccess: () => {
      router.replace(routes.settings);
      router.refresh();
    },
  });
  const message = error ? errorMessage(error) : undefined;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-field">
      {message && <Alert>{message}</Alert>}
      <FormField
        name="nickname"
        label={copy.fields.nickname}
        required
        hint={copy.fields.nicknameHint}
        error={fieldMessage(error, "nickname")}
      >
        {(control) => (
          <Input
            {...control}
            placeholder={copy.placeholders.nickname}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        )}
      </FormField>
      <Button type="submit" disabled={busy}>
        {copy.common.save}
      </Button>
    </form>
  );
}
