import Link from "next/link";

import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";
import type { SpecialDayKind, SpecialDayRepeat } from "@/domain/enums";
import { cn } from "@/lib/cn";
import { routes } from "@/routes";

import { describeSpecialDay } from "../format";
import { kindStyle } from "./kind-style";

export type SpecialDayItem = {
  id: string;
  kind: SpecialDayKind;
  name: string;
  date: string;
  repeat: SpecialDayRepeat;
};

/** An anniversary is gold like on the calendar; the other kinds sit on a white card, as the design draws them. */
function Row({ day }: { day: SpecialDayItem }) {
  const { icon: Icon, tile } = kindStyle[day.kind];
  const gold = day.kind === "anniversary";
  return (
    <Link
      href={routes.specialDay(day.id)}
      className={cn(
        "rounded-card min-h-row-min flex items-center gap-3 px-3.5 py-3",
        gold ? "bg-warning-soft" : "bg-surface",
      )}
    >
      <span className={cn("rounded-chip flex size-10 flex-none items-center justify-center", tile)}>
        <Icon size={iconSize.md} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-row block truncate font-extrabold">{day.name}</span>
        <span className={cn("text-meta block", gold ? "text-warning-text" : "text-text-muted")}>
          {describeSpecialDay(day)}
        </span>
      </span>
    </Link>
  );
}

export function SpecialDayList({ days }: { days: SpecialDayItem[] }) {
  return (
    <ul aria-label={copy.specialDays.title} className="flex flex-col gap-2.5">
      {days.map((day) => (
        <li key={day.id}>
          <Row day={day} />
        </li>
      ))}
    </ul>
  );
}
