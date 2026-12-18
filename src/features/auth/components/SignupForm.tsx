"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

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
import { type ApiError, errorMessage, fieldMessage } from "@/lib/api-client";
import { withNext } from "@/lib/return-path";
import { useFields } from "@/lib/use-fields";
import { apiRoutes, routes } from "@/routes";

import { useAuthForm } from "../hooks/use-auth-form";
import { recoveryStorage } from "../recovery-storage";
import { PasswordRules } from "./PasswordRules";
import { Turnstile } from "./Turnstile";
import { UsernameField } from "./UsernameField";

function usernameMessage(error: ApiError | null) {
  return error?.code === "USERNAME_TAKEN"
    ? copy.errors.usernameTaken(error.suggestions ?? [])
    : fieldMessage(error, "username");
}

function passwordMessage(error: ApiError | null, typed: string) {
  // A "too short" error is out of date as soon as the typed password is long enough.
  const outOfDate =
    error?.fields?.password === "passwordShort" && passwordChecks(typed, config.password).length;
  return outOfDate ? undefined : fieldMessage(error, "password");
}

export function SignupForm({ siteKey, next }: { siteKey: string; next?: string }) {
  const router = useRouter();
  const { values, bind } = useFields({ nickname: "", username: "", password: "" });
  const { onSubmit, error, busy, resetKey } = useAuthForm<{ recoveryCode: string }>({
    path: apiRoutes.signup,
    extra: () => ({ timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
    onSuccess: ({ recoveryCode }) => {
      recoveryStorage.set(recoveryCode);
      router.replace(withNext(routes.recoveryCode, next));
    },
  });
  const message = error ? errorMessage(error) : undefined;
  const usernameError = usernameMessage(error);

  return (
    <>
      <PageHeader back={withNext(routes.login, next)} />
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
        <UsernameField
          placeholder={copy.placeholders.newUsername}
          hint={copy.fields.usernameHint}
          error={usernameError}
          {...bind("username")}
        />
        <FormField
          name="password"
          label={copy.fields.password}
          required
          describedBy="password-rules"
          error={passwordMessage(error, values.password)}
        >
          {(control) => (
            <>
              <PasswordInput
                {...control}
                {...bind("password")}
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
            href={withNext(routes.login, next)}
            className="text-accent inline-block py-2 font-extrabold underline"
          >
            {copy.signup.login}
          </Link>
        </p>
      </form>
    </>
  );
}
