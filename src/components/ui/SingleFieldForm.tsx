"use client";

import { type ReactNode, useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { errorMessage, fieldMessage } from "@/lib/api-client";
import { useApiForm } from "@/lib/use-api-form";
import { useLeaveTo } from "@/lib/use-leave-to";

type Props = {
  /** The API path to PATCH, and the page to go back to once it is saved. */
  path: string;
  leaveTo: string;
  /** Also the key of the field in the request body and in its error messages. */
  name: string;
  label: string;
  /** A function gets what is typed so far, for a hint that shows an example from it. */
  hint: string | ((value: string) => string);
  placeholder: string;
  initial: string;
  submitLabel: string;
  required?: boolean;
  /** More fields (for example read-only ones) shown under the text field. */
  children?: ReactNode;
};

/** A page with one text field and a Save button: the profile name and the private name. */
export function SingleFieldForm(props: Props) {
  const {
    path,
    leaveTo,
    name,
    label,
    hint,
    placeholder,
    initial,
    submitLabel,
    required,
    children,
  } = props;
  const leave = useLeaveTo(leaveTo);
  const [value, setValue] = useState(initial);
  const { onSubmit, error, busy } = useApiForm({ path, method: "PATCH", onSuccess: leave });
  const message = error ? errorMessage(error) : undefined;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col gap-field">
      {message && <Alert>{message}</Alert>}
      <FormField
        name={name}
        label={label}
        required={required}
        hint={typeof hint === "function" ? hint(value.trim() || initial) : hint}
        error={fieldMessage(error, name)}
      >
        {(control) => (
          <Input
            {...control}
            placeholder={placeholder}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        )}
      </FormField>
      {children}
      <Button type="submit" disabled={busy} className="mt-auto">
        {submitLabel}
      </Button>
    </form>
  );
}
