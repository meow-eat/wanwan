import type { RepeatFrequency } from "@/domain/enums";

import type { EventView } from "./server/view";

/** Every field of the form as the person edits it: text stays text until it is sent. */
export interface EventFormValues {
  title: string;
  groupId: string | null;
  categoryId: string | null;
  startDate: string;
  endDate: string;
  timed: boolean;
  startTime: string;
  endTime: string;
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

type EditableEvent = Pick<
  EventView,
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
