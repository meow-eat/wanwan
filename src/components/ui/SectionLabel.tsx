import type { ReactNode } from "react";

/** The small capital heading over a part of a card or sheet. */
export function SectionLabel({ as: Tag, children }: { as: "h2" | "h3"; children: ReactNode }) {
  return <Tag className="text-meta text-text-muted font-extrabold uppercase">{children}</Tag>;
}
