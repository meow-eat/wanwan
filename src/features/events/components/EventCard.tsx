import Link from "next/link";
import type { ReactNode } from "react";

import { routes } from "@/routes";

/** The card of an event in a list. Each list says what goes in front of the title. */
export function EventCard({
  eventId,
  lead,
  title,
  subtitle,
  mark,
}: {
  eventId: string;
  lead: ReactNode;
  title: string;
  subtitle: string;
  /** At the far end of the card. */
  mark?: ReactNode;
}) {
  return (
    <Link
      href={routes.event(eventId)}
      className="rounded-card border-border bg-surface flex items-center gap-3 border px-3 py-2.5"
    >
      {lead}
      <span className="min-w-0 flex-1">
        <span className="text-body block truncate font-bold">{title}</span>
        <span className="text-text-muted text-meta block truncate">{subtitle}</span>
      </span>
      {mark}
    </Link>
  );
}
