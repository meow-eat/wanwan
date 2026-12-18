import { FormField } from "@/components/ui/FormField";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { copy } from "@/copy";

/** Asks for the password again before a sensitive change. */
export function CurrentPasswordField({ error }: { error?: string }) {
  return (
    <FormField name="password" label={copy.fields.currentPassword} required error={error}>
      {(control) => (
        <PasswordInput
          {...control}
          placeholder={copy.placeholders.currentPassword}
          autoComplete="current-password"
        />
      )}
    </FormField>
  );
}
