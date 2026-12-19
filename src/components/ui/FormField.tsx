import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { iconSize } from "@/components/ui/icon-size";

export type FieldControlProps = {
  id: string;
  name: string;
  required: boolean;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
};

type Props = {
  name: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  /** Id of extra help text outside this field, added to `aria-describedby`. */
  describedBy?: string;
  /** Shown on the label row, e.g. "Forgot password?". */
  aside?: ReactNode;
  children: (control: FieldControlProps) => ReactNode;
};

export function FormField({
  name,
  label,
  required = false,
  hint,
  error,
  describedBy,
  aside,
  children,
}: Props) {
  const errorId = `${name}-error`;
  const hintId = `${name}-hint`;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <label
          htmlFor={name}
          className="text-text-muted text-meta font-extrabold tracking-wide uppercase"
        >
          {label}
          {required && (
            <span aria-hidden className="text-danger ml-0.5">
              *
            </span>
          )}
        </label>
        {aside}
      </div>
      {children({
        id: name,
        name,
        required,
        "aria-invalid": Boolean(error),
        "aria-describedby":
          [error ? errorId : hint ? hintId : undefined, describedBy].filter(Boolean).join(" ") ||
          undefined,
      })}
      {error ? (
        <p id={errorId} className="text-danger text-meta mt-1.5 flex items-start gap-1.5 font-bold">
          <CircleAlert size={iconSize.xs} aria-hidden className="mt-px flex-none" />
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-text-muted text-meta mt-1.5">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
