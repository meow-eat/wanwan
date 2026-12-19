import type { HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn("rounded-card border-border bg-surface overflow-hidden border", className)}
      {...props}
    />
  );
}

export function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="font-body! text-text-muted text-meta mt-section mb-1.5 font-extrabold! tracking-wider uppercase">
      {children}
    </h2>
  );
}
