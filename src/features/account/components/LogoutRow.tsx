"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { ListRow } from "@/components/ui/ListRow";
import { Toast } from "@/components/ui/Toast";
import { copy } from "@/copy";
import { recoveryStorage } from "@/features/auth/recovery-storage";
import { api, errorMessage } from "@/lib/api-client";
import { apiRoutes, routes } from "@/routes";

export function LogoutRow() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  async function logout() {
    setBusy(true);
    const result = await api(apiRoutes.logout, "POST");
    setBusy(false);
    // A session that is already gone counts as logged out.
    if (result.ok || result.error.code === "UNAUTHENTICATED") {
      recoveryStorage.clear();
      router.replace(routes.login);
      router.refresh();
      return;
    }
    setOpen(false);
    setToast(errorMessage(result.error) ?? copy.errors.generic);
  }

  return (
    <>
      <ListRow danger icon={LogOut} title={copy.settings.logout} onClick={() => setOpen(true)} />
      <ConfirmSheet
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={logout}
        title={copy.settings.logoutTitle}
        body={copy.settings.logoutBody}
        confirmLabel={copy.settings.logout}
        busy={busy}
      />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
