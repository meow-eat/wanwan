import { z } from "zod";

import { config } from "@/config";
import { repeatFrequencies } from "@/domain/enums";
import { endsBeforeStart, toEventTime } from "@/domain/event-time";
import { isPlainDate } from "@/domain/plain-date";
import { isValidTimezone } from "@/domain/timezone";
import { fitsIn } from "@/lib/char-count";
import { updatedAtField } from "@/lib/updated-at";
import { isWebUrl } from "@/lib/web-url";

/** Error messages are keys of `copy.fieldErrors`. */

const date = z
  .string("required")
  .refine(isPlainDate, "invalid")
  .refine((value) => value >= config.event.firstDate && value <= config.event.lastDate, "invalid");

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const time = z.string("invalid").regex(CLOCK, "invalid");

const title = z
  .string("required")
  .trim()
  .min(1, "required")
  // Counted in characters, not UTF-16 units, so Thai and emoji are not counted twice.
  .refine(fitsIn(config.event.titleMax), "eventTitleLong");

/** Missing, null and blank all mean "none", so the form can send whatever the field holds. */
const optionalText = (max: number, tooLong: "eventNoteLong" | "eventPlaceLong" | "eventLinkLong") =>
  z
    .string("invalid")
    .nullish()
    .transform((value) => (value ?? "").trim())
    .refine(fitsIn(max), tooLong)
    .transform((value) => (value === "" ? null : value));

const link = optionalText(config.event.linkMax, "eventLinkLong").refine(
  (value) => value === null || isWebUrl(value),
  "linkInvalid",
);

const repeatEnd = z.discriminatedUnion(
  "kind",
  [
    z.object({ kind: z.literal("never") }),
    z.object({ kind: z.literal("until"), date }),
    z.object({
      kind: z.literal("count"),
      count: z.int("invalid").min(2, "invalid").max(config.event.maxRepeatCount, "invalid"),
    }),
  ],
  "invalid",
);

const repeat = z
  .object({
    frequency: z.enum(repeatFrequencies, "invalid"),
    interval: z
      .int("invalid")
      .refine(
        (value) => (config.event.repeatIntervals as readonly number[]).includes(value),
        "invalid",
      )
      .default(1),
    end: repeatEnd,
  })
  .nullish()
  .transform((value) => value ?? null);

const reminderMinutes = z
  .array(
    z
      .number("invalid")
      .refine(
        (value) => config.event.reminderMinutes.some((option) => option === value),
        "invalid",
      ),
    "invalid",
  )
  .max(config.event.maxReminders, "reminderTooMany")
  .default([])
  .transform((values) => [...new Set(values)].sort((a, b) => a - b));

const uuidOrNull = z
  .uuid("invalid")
  .nullish()
  .transform((value) => value ?? null);

export const eventFields = z.object({
  title,
  /** Missing or null is a personal event. */
  groupId: uuidOrNull,
  startDate: date,
  /** Missing means a one-day event. */
  endDate: date.optional(),
  /** With `endTime`: a timed event. Neither: all day. */
  startTime: time.nullish().transform((value) => value ?? null),
  endTime: time.nullish().transform((value) => value ?? null),
  /** The zone the times are in. Missing means the person's own zone. */
  tz: z
    .string("invalid")
    .max(config.timezone.maxLength, "timezone")
    .refine(isValidTimezone, "timezone")
    .nullish()
    .transform((value) => value ?? null),
  /** Missing means "use the person's setting" (Settings > hide new events by default). */
  hidden: z
    .boolean("invalid")
    .nullish()
    .transform((value) => value ?? null),
  repeat,
  reminderMinutes,
  categoryId: uuidOrNull,
  place: optionalText(config.event.placeMax, "eventPlaceLong"),
  link,
  note: optionalText(config.event.noteMax, "eventNoteLong"),
});

type EventFields = z.infer<typeof eventFields>;

type Issue = (path: string, message: string) => void;

/** Both clock times or neither; the end is not before the start. Adds an issue for each rule broken. */
export function checkTimes(
  value: Pick<EventFields, "startDate" | "endDate" | "startTime" | "endTime" | "tz">,
  issue: Issue,
) {
  if ((value.startTime === null) !== (value.endTime === null)) {
    issue(value.startTime === null ? "startTime" : "endTime", "required");
    return;
  }
  const endDate = value.endDate ?? value.startDate;
  // The zone is not known yet when it is missing; the order of two times in one zone does not need it.
  const time = toEventTime({ ...value, endDate, tz: value.tz ?? "UTC" });
  if (!endsBeforeStart(time)) return;
  // The date field is wrong when the dates differ; on one day the end time is the one to fix.
  issue(
    endDate === value.startDate && value.endTime !== null ? "endTime" : "endDate",
    "endBeforeStart",
  );
}

/** Rules that look at several fields at once. */
function checkTogether(value: EventFields, context: z.RefinementCtx) {
  const issue: Issue = (path, message) =>
    context.addIssue({ code: "custom", path: [path], message });
  checkTimes(value, issue);
  if (value.repeat?.end.kind === "until" && value.repeat.end.date < value.startDate) {
    issue("repeat", "repeatEndBeforeStart");
  }
}

export const createEventSchema = eventFields.superRefine(checkTogether);

/** An edit sends the whole form, so a field left out is cleared, not kept. */
export const updateEventSchema = eventFields
  .extend({ updatedAt: updatedAtField })
  .superRefine(checkTogether);

const LIST_QUERY_MESSAGE = "invalid";

/** The window of a calendar view: days in the viewer's zone, both ends included. */
export const listEventsSchema = z
  .object({
    from: date,
    to: date,
    groupId: z.uuid(LIST_QUERY_MESSAGE).optional(),
  })
  .refine((value) => value.to >= value.from, { path: ["to"], message: LIST_QUERY_MESSAGE });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type ListEventsInput = z.infer<typeof listEventsSchema>;
