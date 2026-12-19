"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { api } from "@/lib/api-client";
import { apiRoutes } from "@/routes";

/** Follows the phone's time zone unless the user picked one by hand. */
export function TimezoneSync({ saved, auto }: { saved: string; auto: boolean }) {
  const router = useRouter();
  useEffect(() => {
    const device = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!auto || !device || device === saved) return;
    void api(apiRoutes.me, "PATCH", { timezone: device }).then((r) => r.ok && router.refresh());
  }, [saved, auto, router]);
  return null;
}
