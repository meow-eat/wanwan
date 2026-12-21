import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/** The buttons at the foot of a form (Save, then Delete) as one group with a tight gap. */
export function FormActions({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-2", className)}>{children}</div>;
}
