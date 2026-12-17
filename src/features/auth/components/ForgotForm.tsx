"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input, Textarea } from "@/components/ui/Input";
import { Mascot } from "@/components/ui/Mascot";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { copy } from "@/copy";
import { errorMessage, fieldMessage } from "@/lib/api-client";
import { apiRoutes, routes } from "@/routes";
import { useAuthForm } from "../hooks/useAuthForm";
import { RecoveryCodePanel } from "./RecoveryCodePanel";
import { Turnstile } from "./Turnstile";

export function ForgotForm({ siteKey }: { siteKey: string }) {
  const router = useRouter();
  const [values, setValues] = useState({ username: "", recoveryCode: "" });
  const [newCode, setNewCode] = useState<string | null>(null);
  const bind = (key: keyof typeof values) => ({
    value: values[key],
    onChange: (e: { target: { value: string } }) =>
      setValues((v) => ({ ...v, [key]: e.target.value })),
  });
  const { onSubmit, error, busy, resetKey } = useAuthForm<{ recoveryCode: string }>({
    path: apiRoutes.recover,
    onSuccess: (data) => setNewCode(data.recoveryCode),
  });
  const message = error ? errorMessage(error) : undefined;

  // The old code is used up, so the replacement is shown before going back to Login.
  if (newCode) {
    return <RecoveryCodePanel code={newCode} onContinue={() => router.replace(routes.login)} />;
  }

  return (
    <>
      <PageHeader back={routes.login} />
      <div className="flex flex-col items-center px-6 text-center">
        <Mascot name="wave" size="intro" />
        <h1 className="text-title mt-2">{copy.forgot.title}</h1>
        <p className="text-text-muted text-body mt-1">{copy.forgot.body}</p>
      </div>
      <form
        onSubmit={onSubmit}
        noValidate
        className="px-page flex flex-1 flex-col gap-field pt-5 pb-7"
      >
        {message && <Alert>{message}</Alert>}
        <FormField
          name="username"
          label={copy.fields.username}
          required
          error={fieldMessage(error, "username")}
        >
          {(control) => (
            <Input
              {...control}
              placeholder={copy.placeholders.username}
              {...bind("username")}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
            />
          )}
        </FormField>
        <FormField
          name="recoveryCode"
          label={copy.fields.recoveryCode}
          required
          hint={copy.fields.recoveryCodeHint}
          error={fieldMessage(error, "recoveryCode")}
        >
          {(control) => (
            <Textarea
              {...control}
              placeholder={copy.placeholders.recoveryCode}
              {...bind("recoveryCode")}
              rows={2}
              autoCapitalize="none"
              spellCheck={false}
            />
          )}
        </FormField>
        <FormField
          name="newPassword"
          label={copy.fields.newPassword}
          required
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
        <Turnstile siteKey={siteKey} resetKey={resetKey} />
        <Button type="submit" className="mt-auto" disabled={busy}>
          {copy.forgot.submit}
        </Button>
      </form>
    </>
  );
}
