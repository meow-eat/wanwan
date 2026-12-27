import { Card } from "@/components/ui/Card";
import { copy } from "@/copy";
import { plainDateIn } from "@/domain/zoned-time";
import { formatClock, formatEventWhen } from "@/features/events/format";
import type { PollOptionView } from "@/features/events/server/view";

import { pollDateLabel } from "../format";
import { PollDateTile } from "./PollDateTile";

/** The days and clocks of an option as the viewer's zone reads them. */
function labelOf(option: PollOptionView, viewerZone: string, today: string) {
  const { allDay, startsAt, endsAt } = option;
  if (allDay) return pollDateLabel({ ...option, startTime: null, endTime: null }, today);
  const [starts, ends] = [new Date(startsAt!), new Date(endsAt!)];
  return pollDateLabel(
    {
      startDate: plainDateIn(starts, viewerZone),
      endDate: plainDateIn(ends, viewerZone),
      startTime: formatClock(starts, viewerZone),
      endTime: formatClock(ends, viewerZone),
    },
    today,
  );
}

/** The offered dates of an event that is still being voted on. */
export function PollOptions({
  options,
  viewerZone,
  now,
}: {
  options: PollOptionView[];
  viewerZone: string;
  now: Date;
}) {
  const t = copy.poll;
  const today = plainDateIn(now, viewerZone);
  return (
    <Card className="flex flex-col gap-3 p-3.5">
      <div>
        <h2 className="text-card font-heading">{t.choosing}</h2>
        <p className="text-text-muted text-small">{t.votingSoon}</p>
      </div>
      <ul aria-label={t.offered} className="flex flex-col gap-2.5">
        {options.map((option) => {
          const label = labelOf(option, viewerZone, today);
          const { zoneNote } = formatEventWhen(option, viewerZone, now);
          return (
            <li key={option.id} className="flex items-center gap-3">
              <PollDateTile weekday={label.weekday} day={label.day} />
              <span className="text-body min-w-0 flex-1 font-bold">
                {label.text}
                {zoneNote && (
                  <span className="text-text-muted text-small block font-normal">{zoneNote}</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
