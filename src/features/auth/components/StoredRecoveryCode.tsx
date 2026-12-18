"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { copy } from "@/copy";
import { useClientValue } from "@/lib/use-client-value";
import { routes } from "@/routes";

import { recoveryStorage } from "../recovery-storage";
import { RecoveryCodePanel } from "./RecoveryCodePanel";

/** `next` is where the person was going before they signed up, such as an invite link. */
export function StoredRecoveryCode({ next }: { next?: string }) {
  const router = useRouter();
  // undefined while rendering on the server, where there is no session storage.
  const code = useClientValue(recoveryStorage.get, undefined);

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
        router.replace(next ?? routes.welcome);
        recoveryStorage.clear();
      }}
    />
  );
}
