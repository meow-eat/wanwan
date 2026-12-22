import Link from "next/link";

import { copy } from "@/copy";
import type { BarSegment } from "@/domain/calendar";
import type { PlainDate } from "@/domain/plain-date";
import { formatClock } from "@/features/events/format";
import { cn } from "@/lib/cn";
import { routes } from "@/routes";

import { dayNumber, formatDayRange, weekdayShort } from "../format";
import type { CalendarItem } from "../model";
import type { Calendar } from "../server/service";
import { sourceOfEvent, sourceStyle } from "../sources";
import { SpecialDayName } from "./SpecialDayLine";

/** Where the first rail sits and how far the next one is from it, in px. */
const RAIL_LEFT = 2;
const RAIL_STEP = 6;
/** A third rail would cover the date; that event is still named in its rows. */
const MAX_RAILS = 2;

export type WeekDayProps = {
  day: PlainDate;
  /** Column of the day in the week, 0 to 6. */
  column: number;
  today: PlainDate;
  timeZone: string;
  /** Events of this day that are not bars. */
  items: CalendarItem[];
  /** The bars that cover this day. */
  bars: BarSegment<CalendarItem>[];
  specialDays: Calendar["specialDays"];
  todos: Calendar["todoCounts"][number] | undefined;
};

function Rail({ bar, column }: { bar: BarSegment<CalendarItem>; column: number }) {
  return (
    <span
      aria-hidden
      data-testid="event-bar"
      className={cn(
        "absolute w-1",
        sourceStyle[sourceOfEvent(bar.item.event).color].fill,
        column === bar.start && !bar.continuesBefore ? "top-2 rounded-t-full" : "-top-px",
        column === bar.end && !bar.continuesAfter ? "bottom-2 rounded-b-full" : "bottom-0",
      )}
      style={{ left: RAIL_LEFT + bar.lane * RAIL_STEP }}
    />
  );
}

/** The first day of a bar in the week names it; the later ones only say it goes on. */
function BarName({ bar, column }: { bar: BarSegment<CalendarItem>; column: number }) {
  const { event, first, last } = bar.item;
  const starts = column === bar.start;
  return (
    <span className="flex h-[19px] items-center gap-2">
      <span className={cn("text-body truncate", starts ? "font-bold" : "text-text-muted")}>
        {event.title}
      </span>
      {starts && (
        <span className="text-text-muted text-meta flex-none font-bold">
          {formatDayRange({ from: first, to: last })}
        </span>
      )}
    </span>
  );
}

function EventLine({ item, timeZone }: { item: CalendarItem; timeZone: string }) {
  const { event } = item;
  return (
    <span className="flex h-[19px] items-center gap-2">
      <span
        aria-hidden
        className={cn(
          "h-[18px] w-1 flex-none rounded-xs",
          sourceStyle[sourceOfEvent(event).color].fill,
        )}
      />
      <span className="text-text-muted text-meta w-11 flex-none font-bold">
        {event.allDay ? copy.calendar.allDay : formatClock(new Date(event.startsAt!), timeZone)}
      </span>
      <span className="text-body truncate font-bold">{event.title}</span>
    </span>
  );
}

function TodoPill({ day, today, todos }: Pick<WeekDayProps, "day" | "today" | "todos">) {
  if (!todos) return null;
  const left = todos.total - todos.done;
  const text =
    left === 0
      ? copy.calendar.todosDone
      : day === today
        ? copy.calendar.todosLeft(left)
        : copy.calendar.todos(left);
  return (
    <span className="bg-info-soft text-info-text text-meta w-fit rounded-full px-2.5 py-1 font-extrabold">
      {text}
    </span>
  );
}

/**
 * One row of the week: the date, its special days and events, and how many to-dos. The whole row
 * opens the Day view, so the lines stay compact and the target stays large.
 */
export function WeekDay(props: WeekDayProps) {
  const { day, column, today, items, bars, specialDays, todos } = props;
  const empty = items.length + bars.length + specialDays.length === 0 && !todos;
  return (
    <li className="relative">
      {bars
        .filter((bar) => bar.lane < MAX_RAILS)
        .map((bar) => (
          <Rail key={bar.item.key} bar={bar} column={column} />
        ))}
      <Link
        href={routes.calendar("day", day)}
        aria-current={day === today ? "date" : undefined}
        className="flex min-h-[62px] gap-3 px-3 py-2"
      >
        <span
          className={cn(
            "rounded-field h-[46px] w-11 flex-none pt-1 text-center",
            day === today ? "bg-primary text-on-primary" : "bg-surface-soft",
          )}
        >
          <span className="block text-[11px] leading-[15px] font-extrabold">
            {weekdayShort(day)}
          </span>
          <span className="block text-[17px] leading-[23px] font-bold">{dayNumber(day)}</span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-[5px] pt-0.5">
          {specialDays.map((special) => (
            <SpecialDayName key={special.id} name={special.name} />
          ))}
          {bars.map((bar) => (
            <BarName key={bar.item.key} bar={bar} column={column} />
          ))}
          {items.map((item) => (
            <EventLine key={item.key} item={item} timeZone={props.timeZone} />
          ))}
          <TodoPill day={day} today={today} todos={todos} />
          {empty && (
            <span className="text-text-muted text-small font-normal">
              {copy.calendar.nothingPlanned}
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}
