// The Busy rule (SPEC, Busy; docs/decisions/023). Which events count is decided in the database
// (`app_poll_busy`); this says which offered dates those times run into.
import { addPlainDays, type PlainDate } from "./plain-date";
import { type EventTime, occurrencesInWindow, type Repeat } from "./recurrence";
import { plainDateIn, startOfDayIn } from "./zoned-time";

/** One event of one person, as a time and nothing else. */
export interface BusyTime {
  userId: string;
  /** The zone of that person: an all-day date is their whole day. */
  timeZone: string;
  time: EventTime;
  repeat: Repeat | null;
}

type Span = { from: number; to: number };

/** From the first instant to the first one after. Something with no length still takes its instant. */
function spanOf(time: EventTime | ReturnType<typeof occurrencesInWindow>[number], zone: string) {
  const [from, to] = time.allDay
    ? [startOfDayIn(time.startDate, zone), startOfDayIn(addPlainDays(time.endDate, 1), zone)]
    : [time.startsAt, time.endsAt];
  return { from: from.getTime(), to: Math.max(to.getTime(), from.getTime() + 1) };
}

/** Ending at 19:00 does not run into what starts at 19:00. */
const overlaps = (a: Span, b: Span) => a.from < b.to && b.from < a.to;

function daysOf(span: Span, timeZone: string): { from: PlainDate; to: PlainDate } {
  return {
    from: plainDateIn(new Date(span.from), timeZone),
    to: plainDateIn(new Date(span.to - 1), timeZone),
  };
}

function takes(busy: BusyTime, option: EventTime) {
  const wanted = spanOf(option, busy.timeZone);
  // A day either side: the event may be written in a zone where the date differs.
  const { from, to } = daysOf(wanted, busy.timeZone);
  const window = {
    from: addPlainDays(from, -1),
    to: addPlainDays(to, 1),
    timeZone: busy.timeZone,
  };
  return occurrencesInWindow(busy.time, busy.repeat, window).some((hit) =>
    overlaps(spanOf(hit, busy.timeZone), wanted),
  );
}

/** Who is busy at each offered date, by the id of the date. */
export function busyByOption(options: { id: string; time: EventTime }[], busy: BusyTime[]) {
  return new Map(
    options.map(({ id, time }) => [
      id,
      new Set(busy.filter((entry) => takes(entry, time)).map((entry) => entry.userId)),
    ]),
  );
}
