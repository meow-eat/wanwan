"use client";

import { type ChangeEvent, useState } from "react";

/**
 * Controlled text fields in one place, so what was typed survives a failed submit.
 * `bind("name")` gives the `value` and `onChange` for one input.
 */
export function useFields<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState(initial);
  const bind = (key: keyof T) => ({
    value: values[key],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setValues((current) => ({ ...current, [key]: event.target.value })),
  });
  return { values, bind };
}
