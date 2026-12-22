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

export function SectionTitle({ children, tight }: { children: string; tight?: boolean }) {
  return (
    <h2
      className={cn(
        "font-body! text-text-muted text-meta mb-1.5 font-extrabold! tracking-wider uppercase",
        tight ? "mt-4" : "mt-section",
      )}
    >
      {children}
    </h2>
  );
}
