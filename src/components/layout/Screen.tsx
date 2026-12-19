import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * Full-height centred column used by every page. The notch inset lives on the wrapper so that a
 * page's own top padding adds to it instead of replacing it.
 */
export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="flex min-h-dvh flex-col pt-[env(safe-area-inset-top)]">
      <main className={cn("max-w-app mx-auto flex w-full flex-1 flex-col", className)}>
        {children}
      </main>
    </div>
  );
}
