"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Mascot } from "@/components/ui/Mascot";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { config } from "@/config";
import { copy } from "@/copy";
import { passwordChecks } from "@/domain/password";
import { errorMessage, fieldMessage } from "@/lib/api-client";
import { apiRoutes, routes } from "@/routes";
import { useAuthForm } from "../hooks/useAuthForm";
import { recoveryStorage } from "../recovery-storage";
import { PasswordRules } from "./PasswordRules";
import { Turnstile } from "./Turnstile";

export function SignupForm({ siteKey }: { siteKey: string }) {
  const router = useRouter();
  // Controlled, so what was typed survives a failed submit.
  const [values, setValues] = useState({ nickname: "", username: "", password: "" });
  const bind = (key: keyof typeof values) => ({
    value: values[key],
    onChange: (e: { target: { value: string } }) =>
      setValues((v) => ({ ...v, [key]: e.target.value })),
  });
  const { onSubmit, error, busy, resetKey } = useAuthForm<{ recoveryCode: string }>({
    path: apiRoutes.signup,
    extra: () => ({ timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
    onSuccess: ({ recoveryCode }) => {
      recoveryStorage.set(recoveryCode);
      router.replace(routes.recoveryCode);
    },
  });
  const message = error ? errorMessage(error) : undefined;
  const usernameError =
    error?.code === "USERNAME_TAKEN"
      ? copy.errors.usernameTaken(error.suggestions ?? [])
      : fieldMessage(error, "username");

  const passwordKey = error?.fields?.password;
  // A "too short" error is out of date as soon as the typed password is long enough.
  const passwordFixed =
    passwordKey === "passwordShort" && passwordChecks(values.password, config.password).length;

  return (
    <>
      <PageHeader back={routes.login} />
      <div className="flex items-center gap-3 px-6 py-3">
        <Mascot name={error ? "oops" : "wave"} size="heading" />
        <div className="min-w-0">
          <h1 className="text-title">{copy.signup.title}</h1>
          <p className="text-text-muted text-body mt-0.5">
            {error ? copy.signup.errorSubtitle : copy.signup.subtitle}
          </p>
        </div>
      </div>
      <form
        onSubmit={onSubmit}
        noValidate
        className="px-page flex flex-1 flex-col gap-field pt-3 pb-7"
      >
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
              {...bind("nickname")}
              autoComplete="nickname"
            />
          )}
        </FormField>
        <FormField
          name="username"
          label={copy.fields.username}
          required
          hint={copy.fields.usernameHint}
          error={usernameError}
        >
          {(control) => (
            <Input
              {...control}
              placeholder={copy.placeholders.newUsername}
              {...bind("username")}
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
          error={passwordFixed ? undefined : fieldMessage(error, "password")}
        >
          {(control) => (
            <>
              <PasswordInput
                {...control}
                {...bind("password")}
                aria-describedby={[control["aria-describedby"], "password-rules"]
                  .filter(Boolean)
                  .join(" ")}
                placeholder={copy.placeholders.createPassword}
                autoComplete="new-password"
              />
              <PasswordRules id="password-rules" password={values.password} />
            </>
          )}
        </FormField>
        <Turnstile siteKey={siteKey} resetKey={resetKey} />
        <Button type="submit" className="mt-auto" disabled={busy}>
          {copy.signup.submit}
        </Button>
        <p className="text-text-muted text-body text-center">
          {copy.signup.haveAccount}{" "}
          <Link
            href={routes.login}
            className="text-accent inline-block py-2 font-extrabold underline"
          >
            {copy.signup.login}
          </Link>
        </p>
      </form>
    </>
  );
}
