import { Plus } from "lucide-react";
import Link from "next/link";

import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";
import { routes } from "@/routes";

/** The round + above the bottom bar: the way into a new event from Today and the calendar. */
export function AddEventFab({ date }: { date?: string }) {
  return (
    <div className="px-page pointer-events-none sticky bottom-[calc(var(--spacing-nav)+env(safe-area-inset-bottom)+1rem)] mt-auto flex justify-end pt-4">
      <Link
        href={date ? routes.newEventOn(date) : routes.newEvent}
        aria-label={copy.today.addEvent}
        className="bg-primary text-on-primary pointer-events-auto flex size-fab items-center justify-center rounded-slot"
      >
        <Plus size={iconSize.lg} strokeWidth={2.5} aria-hidden />
      </Link>
    </div>
  );
}
