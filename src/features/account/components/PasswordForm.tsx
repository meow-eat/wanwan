"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Toast } from "@/components/ui/Toast";
import { copy } from "@/copy";
import { errorMessage, fieldMessage } from "@/lib/api-client";
import { useApiForm } from "@/lib/use-api-form";
import { apiRoutes } from "@/routes";

export function PasswordForm() {
  const [toast, setToast] = useState<string | null>(null);
  const { onSubmit, error, busy } = useApiForm({
    path: apiRoutes.myPassword,
    onSuccess: (_data, form) => {
      form.reset();
      setToast(copy.security.passwordSaved);
    },
  });
  const message = error ? errorMessage(error) : undefined;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-field">
      {message && <Alert>{message}</Alert>}
      <FormField
        name="password"
        label={copy.fields.currentPassword}
        required
        error={fieldMessage(error, "password")}
      >
        {(control) => (
          <PasswordInput
            {...control}
            placeholder={copy.placeholders.currentPassword}
            autoComplete="current-password"
          />
        )}
      </FormField>
      <FormField
        name="newPassword"
        label={copy.fields.newPassword}
        required
        hint={copy.security.passwordNote}
        error={fieldMessage(error, "newPassword")}
      >
        {(control) => (
          <PasswordInput
            {...control}
            placeholder={copy.placeholders.newPassword}
            autoComplete="new-password"
          />
        )}
      </FormField>
      <Button type="submit" disabled={busy}>
        {copy.common.save}
      </Button>
      <Toast message={toast} onDone={() => setToast(null)} />
    </form>
  );
}
