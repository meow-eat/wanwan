import type { ChangeEventHandler } from "react";

import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { copy } from "@/copy";

type Props = {
  placeholder: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: ChangeEventHandler<HTMLInputElement>;
};

/** The username input of Login, Sign up and Forgot, with the same keyboard behaviour on each. */
export function UsernameField({ placeholder, hint, error, value, onChange }: Props) {
  return (
    <FormField name="username" label={copy.fields.username} required hint={hint} error={error}>
      {(control) => (
        <Input
          {...control}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
        />
      )}
    </FormField>
  );
}
