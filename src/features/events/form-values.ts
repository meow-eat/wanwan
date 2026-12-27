import type { RepeatFrequency } from "@/domain/enums";

import type { PollEventView, ScheduledEventView } from "./server/view";

/** Every field of the form as the person edits it: text stays text until it is sent. */
/** The day and clock of an event, or of one date offered in a vote. */
export interface WhenValues {
  startDate: string;
  endDate: string;
  timed: boolean;
  startTime: string;
  endTime: string;
}

export interface EventFormValues extends WhenValues {
  /** "Find a date": the dates in `pollOptions` are voted on instead of setting one time. */
  finding: boolean;
  pollOptions: WhenValues[];
  title: string;
  groupId: string | null;
  categoryId: string | null;
  place: string;
  link: string;
  note: string;
  repeat: RepeatFrequency | "";
  repeatInterval: number;
  repeatEnd: "never" | "until" | "count";
  repeatUntil: string;
  repeatCount: string;
  reminders: number[];
  hidden: boolean;
}

const DEFAULT_REPEAT_COUNT = 10;

/** Times a new event starts with (the design shows a timed event; "All day" is one tap away). */
const FIRST_START_TIME = "09:00";
const FIRST_END_TIME = "10:00";

export function blankValues(defaults: {
  date: string;
  hidden: boolean;
  groupId?: string | null;
}): EventFormValues {
  return {
    finding: false,
    pollOptions: [],
    title: "",
    groupId: defaults.groupId ?? null,
    categoryId: null,
    startDate: defaults.date,
    endDate: defaults.date,
    timed: true,
    startTime: FIRST_START_TIME,
    endTime: FIRST_END_TIME,
    place: "",
    link: "",
    note: "",
    repeat: "",
    repeatInterval: 1,
    repeatEnd: "never",
    repeatUntil: defaults.date,
    repeatCount: String(DEFAULT_REPEAT_COUNT),
    reminders: [],
    hidden: defaults.hidden,
  };
}

/** A new date to offer: a timed one, as a new event starts. */
export const blankWhen = (date: string): WhenValues => ({
  startDate: date,
  endDate: date,
  timed: true,
  startTime: FIRST_START_TIME,
  endTime: FIRST_END_TIME,
});

/** Where the event was going before "Find a date" had to move it. */
export type Kept = Pick<EventFormValues, "groupId" | "categoryId">;

/**
 * A vote is for a friends group, so any other choice of "where" moves to the first of them. Going
 * back puts the choice back: otherwise a "Just me" event would be saved into that group unnoticed.
 */
export function switchMode(
  values: EventFormValues,
  finding: boolean,
  friendsIds: string[],
  kept: Kept | null,
): { values: EventFormValues; kept: Kept | null } {
  if (!finding) return { values: { ...values, ...kept, finding }, kept: null };
  if (friendsIds.includes(values.groupId ?? "")) return { values: { ...values, finding }, kept };
  const { groupId, categoryId } = values;
  const moved = { ...values, finding, groupId: friendsIds[0] ?? null, categoryId: null };
  return { values: moved, kept: { groupId, categoryId } };
}

type EditableEvent = Pick<
  ScheduledEventView,
  | "title"
  | "group"
  | "category"
  | "startDate"
  | "endDate"
  | "startTime"
  | "endTime"
  | "place"
  | "link"
  | "note"
  | "repeat"
  | "reminderMinutes"
  | "hidden"
>;

type RepeatOfEvent = EditableEvent["repeat"];

function endValuesOf(
  end: { kind: string; date?: string; count?: number } | undefined,
  date: string,
) {
  return {
    repeatEnd: (end?.kind ?? "never") as EventFormValues["repeatEnd"],
    repeatUntil: end?.date ?? date,
    repeatCount: String(end?.count ?? DEFAULT_REPEAT_COUNT),
  };
}

/** The repeat part of the form: the end that was saved, and sensible values for the others. */
function repeatValuesOf(repeat: RepeatOfEvent, date: string) {
  return {
    repeat: repeat?.frequency ?? ("" as const),
    repeatInterval: repeat?.interval ?? 1,
    ...endValuesOf(repeat?.end as Parameters<typeof endValuesOf>[0], date),
  };
}

/** The form for an event that exists. Times are in the event's own zone, as they were typed. */
export function valuesOfEvent(event: EditableEvent): EventFormValues {
  const base = blankValues({ date: event.startDate, hidden: event.hidden });
  return {
    ...base,
    title: event.title,
    groupId: event.group?.id ?? null,
    categoryId: event.category?.id ?? null,
    endDate: event.endDate,
    timed: event.startTime !== null,
    startTime: event.startTime ?? base.startTime,
    endTime: event.endTime ?? base.endTime,
    place: event.place ?? "",
    link: event.link ?? "",
    note: event.note ?? "",
    ...repeatValuesOf(event.repeat, event.startDate),
    reminders: [...event.reminderMinutes],
  };
}

/** The form for a vote: its words only, as the dates and the group cannot change. */
export function valuesOfPoll(event: PollEventView, today: string): EventFormValues {
  return {
    ...blankValues({ date: today, hidden: false }),
    finding: true,
    title: event.title,
    groupId: event.group?.id ?? null,
    categoryId: event.category?.id ?? null,
    place: event.place ?? "",
    link: event.link ?? "",
    note: event.note ?? "",
  };
}

export const whenBody = (when: WhenValues) => ({
  startDate: when.startDate,
  endDate: when.endDate,
  startTime: when.timed ? when.startTime : null,
  endTime: when.timed ? when.endTime : null,
});

function wordsOf(values: EventFormValues) {
  const { title, categoryId, place, link, note } = values;
  return { title, categoryId, place, link, note };
}

/** What `PATCH` takes for a vote (without `updatedAt`). */
export const toPollUpdateBody = (values: EventFormValues) => ({
  ...wordsOf(values),
  polling: true,
});

function repeatBody(values: EventFormValues) {
  if (values.repeat === "") return null;
  const end = {
    never: { kind: "never" },
    until: { kind: "until", date: values.repeatUntil },
    count: { kind: "count", count: Number(values.repeatCount) },
  }[values.repeatEnd];
  return { frequency: values.repeat, interval: values.repeatInterval, end };
}

/** What the API takes. `tz` is where the times were typed; an all-day event sends no clock. */
export function toRequestBody(values: EventFormValues, tz: string) {
  if (values.finding) {
    const pollOptions = values.pollOptions.map(whenBody);
    return { ...wordsOf(values), groupId: values.groupId, tz, pollOptions };
  }
  return {
    title: values.title,
    groupId: values.groupId,
    categoryId: values.categoryId,
    startDate: values.startDate,
    endDate: values.endDate,
    startTime: values.timed ? values.startTime : null,
    endTime: values.timed ? values.endTime : null,
    tz: values.timed ? tz : null,
    hidden: values.hidden,
    repeat: repeatBody(values),
    reminderMinutes: values.reminders,
    place: values.place,
    link: values.link,
    note: values.note,
  };
}
