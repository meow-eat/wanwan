import { copy } from "@/copy";
import type { Dot, SourceKind } from "@/domain/calendar";
import type { GroupColor, GroupKind } from "@/domain/enums";

/** The colour names a source can have; each has a `bg-*`, `border-*` and soft background. */
export type SourceColor = "cal-mine" | "cal-special" | GroupColor;

export const SPECIAL_KEY = "special";
export const MINE_KEY = "mine";
/** One chip for the duo: its events and the other person's own ones, which a duo may see. */
export const DUO_KEY = "duo";

// Written out in full so Tailwind sees every class.
export const sourceStyle: Record<SourceColor, { fill: string; edge: string; soft: string }> = {
  "cal-mine": { fill: "bg-cal-mine", edge: "border-cal-mine", soft: "bg-cal-mine-soft" },
  "cal-special": { fill: "bg-cal-special", edge: "border-cal-special", soft: "bg-warning-soft" },
  "group-duo": { fill: "bg-group-duo", edge: "border-group-duo", soft: "bg-cat-activity-bg" },
  "group-purple": {
    fill: "bg-group-purple",
    edge: "border-group-purple",
    soft: "bg-cal-purple-soft",
  },
  "group-blue": { fill: "bg-group-blue", edge: "border-group-blue", soft: "bg-cal-mine-soft" },
  "group-green": { fill: "bg-group-green", edge: "border-group-green", soft: "bg-success-soft" },
  "group-yellow": { fill: "bg-group-yellow", edge: "border-group-yellow", soft: "bg-warning-soft" },
};

interface EventSource {
  isMine: boolean;
  groupId: string | null;
  groupName: string | null;
  groupKind: GroupKind | null;
  groupColor: GroupColor | null;
}

export interface Source extends Dot<SourceColor> {
  key: string;
  label: string;
}

function duoSource(color: GroupColor): Source {
  return { key: DUO_KEY, label: copy.calendar.myPerson, color, kind: "duo" };
}

/** Whose calendar an event is from: the person's own, the other person's, or a group's. */
export function sourceOfEvent(event: EventSource): Source {
  if (!event.groupId) {
    // Only a duo lets someone see another person's own events.
    if (!event.isMine) return duoSource("group-duo");
    return { key: MINE_KEY, label: copy.calendar.justMe, color: "cal-mine", kind: "mine" };
  }
  if (event.groupKind === "duo") return duoSource(event.groupColor!);
  return { key: event.groupId, label: event.groupName!, color: event.groupColor!, kind: "friends" };
}

/**
 * The chips: own events, every group (the duo first), then special days. A group only seen in the
 * events (an archived one) gets a chip too, so it can be turned off like the others.
 */
export function sourceChips(
  groups: readonly { id: string; name: string; kind: GroupKind; color: GroupColor }[],
  events: readonly EventSource[],
) {
  const all = [
    sourceOfEvent({
      groupId: null,
      groupName: null,
      groupKind: null,
      groupColor: null,
      isMine: true,
    }),
    ...groups.map(({ id, name, kind, color }) =>
      sourceOfEvent({
        groupId: id,
        groupName: name,
        groupKind: kind,
        groupColor: color,
        isMine: true,
      }),
    ),
    ...events.map(sourceOfEvent),
  ];
  const unique = [...new Map(all.map((source) => [source.key, source])).values()];
  const order: SourceKind[] = ["mine", "duo", "friends"];
  return [
    ...unique.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)),
    { key: SPECIAL_KEY, label: copy.calendar.specialDays, color: "cal-special" as const },
  ];
}
