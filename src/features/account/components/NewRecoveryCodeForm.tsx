"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { copy } from "@/copy";
import { RecoveryCodePanel } from "@/features/auth/components/RecoveryCodePanel";
import { errorMessage, fieldMessage } from "@/lib/api-client";
import { useApiForm } from "@/lib/use-api-form";
import { apiRoutes, routes } from "@/routes";

import { CurrentPasswordField } from "./CurrentPasswordField";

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
      <CurrentPasswordField error={fieldMessage(error, "password")} />
      <Button type="submit" disabled={busy}>
        {copy.security.codeSubmit}
      </Button>
    </form>
  );
}
