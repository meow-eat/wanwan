"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { copy } from "@/copy";
import { RecoveryCodePanel } from "@/features/auth/components/RecoveryCodePanel";
import { errorMessage, fieldMessage } from "@/lib/api-client";
import { useApiForm } from "@/lib/use-api-form";
import { apiRoutes, routes } from "@/routes";

export function NewRecoveryCodeForm() {
  const router = useRouter();
  const [code, setCode] = useState<string | null>(null);
  const { onSubmit, error, busy } = useApiForm<{ recoveryCode: string }>({
    path: apiRoutes.myRecoveryCode,
    onSuccess: (data) => setCode(data.recoveryCode),
  });
  const message = error ? errorMessage(error) : undefined;

  if (code) {
    return <RecoveryCodePanel code={code} onContinue={() => router.replace(routes.security)} />;
  }
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-field">
      <p className="text-text-muted text-body">{copy.security.codeNote}</p>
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
      <Button type="submit" disabled={busy}>
        {copy.security.codeSubmit}
      </Button>
    </form>
  );
}
