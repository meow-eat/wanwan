import type { ReactNode } from "react";

import { BottomNav } from "@/components/layout/BottomNav";
import { Screen } from "@/components/layout/Screen";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { TimezoneSync } from "@/features/account/components/TimezoneSync";
import { requireUser } from "@/features/auth/server/current-user";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <Screen className="pb-[calc(var(--spacing-nav)+env(safe-area-inset-bottom))]">
      <ToastProvider>
        {children}
        <TimezoneSync saved={user.timezone} auto={user.timezoneAuto} />
        <BottomNav />
      </ToastProvider>
    </Screen>
  );
}
