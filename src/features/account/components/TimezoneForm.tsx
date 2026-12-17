"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Select } from "@/components/ui/Input";
import { Segmented } from "@/components/ui/Segmented";
import { copy } from "@/copy";
import { timezoneCity } from "@/domain/timezone";
import { api, errorMessage } from "@/lib/api-client";
import { apiRoutes, routes } from "@/routes";

const noChanges = () => () => {};
const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function TimezoneForm({ saved, auto }: { saved: string; auto: boolean }) {
  const router = useRouter();
  const device = useSyncExternalStore(noChanges, deviceZone, () => saved);
  const [mode, setMode] = useState<"device" | "choose">(auto ? "device" : "choose");
  const [zone, setZone] = useState(saved);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const zones = [...new Set([saved, ...Intl.supportedValuesOf("timeZone")])].sort();

  async function save() {
    setBusy(true);
    const isAuto = mode === "device";
    const result = await api(apiRoutes.me, "PATCH", {
      timezone: isAuto ? device : zone,
      timezoneAuto: isAuto,
    });
    setBusy(false);
    if (!result.ok) return setError(errorMessage(result.error) ?? copy.errors.generic);
    router.replace(routes.settings);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-field">
      {error && <Alert>{error}</Alert>}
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
      <Button onClick={save} disabled={busy}>
        {copy.common.save}
      </Button>
    </div>
  );
}
