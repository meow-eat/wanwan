"use client";

import Link from "next/link";

import { dayGrid, type GridBlock } from "@/domain/day-grid";
import type { PlainDate } from "@/domain/plain-date";
import { plainDateIn, zonedParts } from "@/domain/zoned-time";
import { formatClock } from "@/features/events/format";
import { cn } from "@/lib/cn";
import { useClientValue } from "@/lib/use-client-value";
import { routes } from "@/routes";

import type { CalendarItem } from "../model";
import { sourceOfEvent, sourceStyle } from "../sources";

/** Height of one hour and width of the hour labels, in px. */
const HOUR_PX = 38;
const LABEL_PX = 46;
/** The now line starts just after the hour labels. */
const NOW_LEFT_PX = 38;
const MINUTES = 60;
/** A shorter block has room for the title only. */
const TWO_LINES_MINUTES = 45;

type Timed = { item: CalendarItem; startsAt: Date; endsAt: Date };

function Block({
  block,
  top,
  timeZone,
}: {
  block: GridBlock<Timed>;
  top: number;
  timeZone: string;
}) {
  const { event } = block.item.item;
  const style = sourceStyle[sourceOfEvent(event).color];
  const width = `(100% - ${LABEL_PX}px) / ${block.columns}`;
  const detail = [
    `${formatClock(block.item.startsAt, timeZone)} – ${formatClock(block.item.endsAt, timeZone)}`,
    event.groupName,
    event.place,
  ];
  return (
    <Link
      href={routes.event(event.eventId)}
      className={cn(
        "absolute overflow-hidden rounded-[12px] border-l-4 px-2.5 leading-[15px]",
        block.end - block.start >= TWO_LINES_MINUTES && "py-[3px]",
        style.edge,
        style.soft,
      )}
      style={{
        top: ((block.start - top) / MINUTES) * HOUR_PX + 1,
        height: ((block.end - block.start) / MINUTES) * HOUR_PX - 3,
        left: `calc(${LABEL_PX}px + ${width} * ${block.column})`,
        width: `calc(${width} - 2px)`,
      }}
    >
      <span className="text-small block truncate font-bold">{event.title}</span>
      {block.end - block.start >= TWO_LINES_MINUTES && (
        <span className="text-text-muted block truncate text-[11px] font-bold">
          {detail.filter(Boolean).join(" · ")}
        </span>
      )}
    </Link>
  );
}

/** Minutes since midnight now, when `day` is today; only the browser knows. */
function useNowMinute(day: PlainDate, timeZone: string) {
  return useClientValue(() => {
    const now = new Date();
    if (plainDateIn(now, timeZone) !== day) return null;
    const { hour, minute } = zonedParts(now, timeZone);
    return hour * MINUTES + minute;
  }, null);
}

type Props = { items: CalendarItem[]; day: PlainDate; timeZone: string };

/** The hours of one day with its timed events; those that overlap stand side by side. */
export function HourGrid({ items, day, timeZone }: Props) {
  const timed = items.map((item) => ({
    item,
    startsAt: new Date(item.event.startsAt!),
    endsAt: new Date(item.event.endsAt!),
  }));
  const { fromHour, toHour, blocks } = dayGrid(timed, day, timeZone);
  const now = useNowMinute(day, timeZone);
  const top = fromHour * MINUTES;
  const hours = Array.from({ length: toHour - fromHour }, (_, index) => fromHour + index);
  return (
    <div className="px-page mt-2.5">
      <div className="relative" style={{ height: hours.length * HOUR_PX }}>
        {hours.map((hour, index) => (
          <div
            key={hour}
            aria-hidden
            className="border-border text-text-muted absolute inset-x-0 border-t pt-0.5 text-[11px] leading-[15px] font-extrabold"
            style={{ top: index * HOUR_PX, height: HOUR_PX }}
          >
            {`${String(hour).padStart(2, "0")}:00`}
          </div>
        ))}
        {blocks.map((block) => (
          <Block key={block.item.item.key} block={block} top={top} timeZone={timeZone} />
        ))}
        {now !== null && now >= top && now <= toHour * MINUTES && (
          <span
            aria-hidden
            className="bg-group-duo before:bg-group-duo pointer-events-none absolute right-0 h-0.5 before:absolute before:-top-1 before:-left-1 before:size-2.5 before:rounded-full"
            style={{ top: ((now - top) / MINUTES) * HOUR_PX, left: NOW_LEFT_PX }}
          />
        )}
      </div>
    </div>
  );
}
