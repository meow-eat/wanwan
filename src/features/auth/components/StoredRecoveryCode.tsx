"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { copy } from "@/copy";
import { routes } from "@/routes";
import { recoveryStorage } from "../recovery-storage";
import { RecoveryCodePanel } from "./RecoveryCodePanel";

const noChanges = () => () => {};

export function StoredRecoveryCode() {
  const router = useRouter();
  // undefined while rendering on the server, where there is no session storage.
  const code = useSyncExternalStore(noChanges, recoveryStorage.get, () => undefined);

  if (code === undefined) return null;
  if (!code) {
    return (
      <EmptyState
        mascot="search"
        title={copy.recovery.missingTitle}
        body={copy.recovery.missingBody}
      >
        <Link href={routes.home} className={buttonClass()}>
          {copy.common.goToToday}
        </Link>
      </EmptyState>
    );
  }
  return (
    <RecoveryCodePanel
      code={code}
      onContinue={() => {
        router.replace(routes.welcome);
        recoveryStorage.clear();
      }}
    />
  );
}
