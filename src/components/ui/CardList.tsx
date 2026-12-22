import type { ReactNode } from "react";

/** A card whose rows are divided by thin lines. Children are `li` elements. */
export function CardList({ children }: { children: ReactNode }) {
  return (
    <ul className="rounded-card border-border bg-surface divide-divider divide-y overflow-hidden border">
      {children}
    </ul>
  );
}
