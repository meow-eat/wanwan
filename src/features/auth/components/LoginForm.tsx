"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Mascot } from "@/components/ui/Mascot";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { copy } from "@/copy";
import { errorMessage, fieldMessage } from "@/lib/api-client";
import { apiRoutes, routes } from "@/routes";
import { useAuthForm } from "../hooks/useAuthForm";
import { recoveryStorage } from "../recovery-storage";
import { Turnstile } from "./Turnstile";

export function LoginForm({ siteKey }: { siteKey: string }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const { onSubmit, error, busy, resetKey } = useAuthForm({
    path: apiRoutes.login,
    onSuccess: () => {
      recoveryStorage.clear();
      router.replace(routes.home);
      router.refresh();
    },
  });
  const failed = error?.code === "BAD_CREDENTIALS";
  const message = error ? errorMessage(error) : undefined;

  return (
    <>
      <div className="flex flex-col items-center text-center">
        {error ? <Mascot name="oops" size="alert" /> : <Mascot name="wave" size="hero" />}
        <h1 className="text-display mt-4">{copy.appName}</h1>
        {!error && <p className="text-text-muted text-row mt-1">{copy.tagline}</p>}
      </div>
      <form onSubmit={onSubmit} noValidate className="mt-7 flex flex-col gap-field">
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
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
            />
          )}
        </FormField>
        <FormField
          name="password"
          label={copy.fields.password}
          required
          error={fieldMessage(error, "password") ?? (failed ? copy.errors.capsLock : undefined)}
          aside={
            <Link href={routes.forgot} className="text-accent text-meta -my-3 py-3 font-extrabold">
              {copy.login.forgot}
            </Link>
          }
        >
          {(control) => (
            <PasswordInput
              {...control}
              placeholder={copy.placeholders.password}
              autoComplete="current-password"
            />
          )}
        </FormField>
        <Turnstile siteKey={siteKey} resetKey={resetKey} />
        <Button type="submit" className="mt-2" disabled={busy}>
          {copy.login.submit}
        </Button>
      </form>
      <p className="text-text-muted text-body mt-5 text-center">
        {copy.login.newHere}{" "}
        <Link
          href={routes.signup}
          className="text-accent inline-block py-2 font-extrabold underline"
        >
          {copy.login.create}
        </Link>
      </p>
    </>
  );
}
