"use client";

import { EyeOff } from "lucide-react";
import { useState } from "react";

import { ListRow } from "@/components/ui/ListRow";
import { Switch } from "@/components/ui/Switch";
import { Toast } from "@/components/ui/Toast";
import { copy } from "@/copy";
import { api, errorMessage } from "@/lib/api-client";
import { apiRoutes } from "@/routes";

export function HideByDefaultRow({ initial }: { initial: boolean }) {
  const [checked, setChecked] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  async function change(next: boolean) {
    setChecked(next);
    setBusy(true);
    const result = await api(apiRoutes.me, "PATCH", { hideByDefault: next });
    setBusy(false);
    if (!result.ok) {
      setChecked(!next);
      setToast(errorMessage(result.error) ?? copy.errors.generic);
    }
  }

  return (
    <>
      <ListRow
        icon={EyeOff}
        title={copy.settings.hideTitle}
        description={copy.settings.hideBody}
        control={
          <Switch
            checked={checked}
            onChange={change}
            disabled={busy}
            label={copy.settings.hideTitle}
          />
        }
      />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
