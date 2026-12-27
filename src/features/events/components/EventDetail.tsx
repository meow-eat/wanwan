import { Bell, Clock, EyeOff, Link2, MapPin, Repeat, Users } from "lucide-react";
import type { ReactNode } from "react";

import { Card } from "@/components/ui/Card";
import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";
import { categoryStyle } from "@/features/categories/components/category-style";
import { groupChipClass } from "@/features/groups/components/colors";
import { cn } from "@/lib/cn";
import { mapsSearchUrl } from "@/lib/maps-url";

import { formatEventWhen } from "../format";
import type { EventView, ScheduledEventView } from "../server/view";
import { EventLater } from "./EventLater";

const t = copy.events;
const linkClass = "text-accent font-extrabold underline";
const badgeClass =
  "text-meta inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-extrabold";

function Line({ icon: Icon, children }: { icon: typeof Bell; children: ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon size={iconSize.sm} aria-hidden className="text-text-muted mt-0.5 flex-none" />
      <div className="text-row text-text-muted min-w-0 flex-1 break-words">{children}</div>
    </div>
  );
}

function ExternalLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn(linkClass, className)}>
      {children}
    </a>
  );
}

/** Group, category and repeat as the three chips above the title. */
function Badges({ event }: { event: EventView }) {
  const { group, category, repeat } = event;
  const CategoryIcon = category ? categoryStyle[category.color].icon : null;
  return (
    <div className="flex flex-wrap gap-2">
      {group && (
        <span className={cn(badgeClass, groupChipClass[group.color])}>
          <Users size={iconSize.xs} aria-hidden />
          {group.kind === "duo" ? t.us : group.name}
        </span>
      )}
      {category && CategoryIcon && (
        <span className={cn(badgeClass, categoryStyle[category.color].chip)}>
          <CategoryIcon size={iconSize.xs} aria-hidden />
          {category.name}
        </span>
      )}
      {repeat && (
        <span className={cn(badgeClass, "bg-surface-soft text-accent")}>
          <Repeat size={iconSize.xs} aria-hidden />
          {t.repeatsLabel(repeat.frequency, repeat.interval)}
        </span>
      )}
    </div>
  );
}

/** The day, the clock in the viewer's zone, and where the event was set if that is another zone. */
function WhenLine({
  event,
  viewerZone,
  now,
}: {
  event: ScheduledEventView;
  viewerZone: string;
  now: Date;
}) {
  const when = formatEventWhen(event, viewerZone, now);
  return (
    <Line icon={Clock}>
      {when.date}
      {when.time ? <> · {when.time}</> : <> · {t.allDay}</>}
      {when.zoneNote && <span className="block">{when.zoneNote}</span>}
    </Line>
  );
}

function Extras({ event }: { event: EventView }) {
  const reminders = event.reminderMinutes.map((minutes) => t.reminderShort[minutes] ?? "");
  return (
    <>
      {event.place && (
        <Line icon={MapPin}>
          {event.place}
          <ExternalLink href={mapsSearchUrl(event.place)} className="mt-0.5 block">
            {t.openInMaps}
          </ExternalLink>
        </Line>
      )}
      {event.link && (
        <Line icon={Link2}>
          <ExternalLink href={event.link}>{event.link}</ExternalLink>
        </Line>
      )}
      {reminders.length > 0 && <Line icon={Bell}>{t.reminderLine(reminders)}</Line>}
      {event.hidden && <Line icon={EyeOff}>{t.hiddenLine}</Line>}
    </>
  );
}

/** The event as the design shows it: chips, big title, then lines on the page. The other cards come later. */
export function EventDetail({
  event,
  viewerZone,
  now,
  rsvp,
  comments,
  poll,
}: {
  event: EventView;
  viewerZone: string;
  now: Date;
  /** The "Are you going?" card, for the events that have one. */
  rsvp?: ReactNode;
  /** The dates and their ticks, while the event is still being voted on. */
  poll?: ReactNode;
  /** The thread, for the events shared into a group. */
  comments?: ReactNode;
}) {
  return (
    <div className="px-page flex flex-1 flex-col gap-3 pb-8">
      {/* The vote page of the design has no chips: the title leads. */}
      {event.status !== "polling" && <Badges event={event} />}
      <h1
        className={cn("break-words", event.status === "polling" ? "text-heading" : "text-display")}
      >
        {event.title}
      </h1>
      {event.status === "polling" ? (
        poll
      ) : (
        <WhenLine event={event} viewerZone={viewerZone} now={now} />
      )}
      <Extras event={event} />
      {event.note && (
        <Card className="mt-2 p-4">
          <p className="text-body break-words whitespace-pre-wrap">{event.note}</p>
        </Card>
      )}
      <div className="mt-2 flex flex-col gap-3">
        {rsvp}
        {event.status !== "polling" && <EventLater />}
        {comments}
      </div>
      {!event.byMe && event.creatorName && (
        <p className="text-text-muted text-body">{t.by(event.creatorName)}</p>
      )}
    </div>
  );
}
