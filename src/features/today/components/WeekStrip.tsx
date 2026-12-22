import Link from "next/link";

import { copy } from "@/copy";
import { weekOf } from "@/domain/calendar";
import { eachPlainDate, type PlainDate } from "@/domain/plain-date";
import { dayNumber, weekdayLetter } from "@/features/calendar/format";
import { formatPlainDay } from "@/features/events/format";
import { cn } from "@/lib/cn";
import { routes } from "@/routes";

type Props = { today: PlainDate; selected: PlainDate };

/** Monday to Sunday; picking a day shows it on this page. */
export function WeekStrip({ today, selected }: Props) {
  const { from, to } = weekOf(selected);
  return (
    <nav aria-label={copy.calendar.weekStrip} className="px-page grid grid-cols-7 gap-1.5 pt-2">
      {eachPlainDate(from, to).map((day) => (
        <Link
          key={day}
          href={day === today ? routes.home : routes.homeOn(day)}
          // Switching days is not a new page to go back through, and keeps the scroll.
          replace
          scroll={false}
          aria-current={day === selected ? "date" : undefined}
          className={cn(
            "rounded-field flex h-[53px] flex-col items-center justify-center gap-px border",
            day === selected
              ? "bg-primary border-primary text-on-primary"
              : "bg-surface border-border",
            day === today && day !== selected && "border-primary-pressed",
          )}
        >
          <span
            className={cn(
              "text-[11px] leading-[15px] font-extrabold",
              day !== selected && "text-text-muted",
            )}
          >
            {weekdayLetter(day)}
          </span>
          <span className="text-field leading-[22px] font-bold">{dayNumber(day)}</span>
          {/* Said after the letter and number, which the name has to keep (axe). */}
          <span className="sr-only">, {formatPlainDay(day, today)}</span>
        </Link>
      ))}
    </nav>
  );
}
