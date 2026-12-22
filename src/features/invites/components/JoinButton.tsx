"use client";

import { useRouter } from "next/navigation";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { copy } from "@/copy";
import { api } from "@/lib/api-client";
import { useApiAction } from "@/lib/use-api-action";
import { apiRoutes, routes } from "@/routes";

/** Joins, then opens the group. If the link just stopped working, the page is shown again. */
export function JoinButton({ token, label }: { token: string; label: string }) {
  const router = useRouter();
  const { run, busy, error, message } = useApiAction();

  const join = () =>
    run(
      async () => {
        const result = await api<{ groupId: string }>(apiRoutes.join(token), "POST");
        // The server decides what "full" or "expired" looks like, so ask it again.
        if (!result.ok && ["GROUP_FULL", "INVITE_UNAVAILABLE"].includes(result.error.code)) {
          router.refresh();
        }
        return result;
      },
      ({ groupId }) => router.replace(routes.group(groupId)),
    );

  return (
    <>
      {error && <Alert>{message ?? copy.errors.generic}</Alert>}
      <Button onClick={join} disabled={busy}>
        {label}
      </Button>
    </>
  );
}
