"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Select } from "@/components/ui/Input";
import { Segmented } from "@/components/ui/Segmented";
import { copy } from "@/copy";
import { timezoneCity } from "@/domain/timezone";
import { errorMessage } from "@/lib/api-client";
import { useApiForm } from "@/lib/use-api-form";
import { useClientValue } from "@/lib/use-client-value";
import { apiRoutes, routes } from "@/routes";

const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function TimezoneForm({ saved, auto }: { saved: string; auto: boolean }) {
  const router = useRouter();
  const device = useClientValue(deviceZone, saved);
  const [mode, setMode] = useState<"device" | "choose">(auto ? "device" : "choose");
  const [zone, setZone] = useState(saved);
  const zones = useMemo(
    () => [...new Set([saved, ...Intl.supportedValuesOf("timeZone")])].sort(),
    [saved],
  );
  const { onSubmit, error, busy } = useApiForm({
    path: apiRoutes.me,
    method: "PATCH",
    extra: () => ({ timezone: mode === "device" ? device : zone, timezoneAuto: mode === "device" }),
    onSuccess: () => {
      router.replace(routes.settings);
      router.refresh();
    },
  });
  const message = error ? errorMessage(error) : undefined;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-field">
      {message && <Alert>{message}</Alert>}
      <Segmented
        label={copy.timezone.title}
        value={mode}
        onChange={setMode}
        options={[
          { value: "device", label: copy.timezone.device },
          { value: "choose", label: copy.timezone.choose },
        ]}
      />
      {mode === "device" ? (
        <p className="text-text-muted text-body">
          {copy.timezone.deviceHint(timezoneCity(device))}
        </p>
      ) : (
        <FormField name="timezone" label={copy.timezone.select} required>
          {(control) => (
            <Select {...control} value={zone} onChange={(e) => setZone(e.target.value)}>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </Select>
          )}
        </FormField>
      )}
      <Button type="submit" disabled={busy}>
        {copy.common.save}
      </Button>
    </form>
  );
}
