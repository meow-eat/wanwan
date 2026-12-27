import { z } from "zod";

import { config } from "@/config";
import { checkTimes, eventFields } from "@/features/events/schema";
import { updatedAtField } from "@/lib/updated-at";

/** Error messages are keys of `copy.fieldErrors`. */

const about = eventFields.pick({
  title: true,
  categoryId: true,
  place: true,
  link: true,
  note: true,
});

/** A Hidden vote would have nobody to answer it, so asking for one is refused. */
const hidden = z.literal(false, "invalid").nullish();

const option = eventFields
  .pick({ startDate: true, endDate: true, startTime: true, endTime: true })
  .superRefine((value, context) =>
    checkTimes({ ...value, tz: null }, (path, message) =>
      context.addIssue({ code: "custom", path: [path], message }),
    ),
  );

export const createPollSchema = about.extend({
  groupId: z.uuid("invalid"),
  tz: eventFields.shape.tz,
  hidden,
  pollOptions: z
    .array(option, "required")
    .min(config.poll.minOptions, "pollTooFew")
    .max(config.poll.maxOptions, "pollTooMany"),
});

/** The words of a vote. Its dates and its group stay as they were offered. */
export const updatePollSchema = about.extend({
  polling: z.literal(true),
  hidden,
  updatedAt: updatedAtField,
});

/** The dates the person ticked. An empty list is an answer too: none of them works. */
export const votesSchema = z.object({
  optionIds: z.array(z.uuid("invalid")).max(config.poll.maxOptions, "invalid"),
});

export const pickSchema = z.object({ optionId: z.uuid("invalid") });

export type VotesInput = z.infer<typeof votesSchema>;
export type PickInput = z.infer<typeof pickSchema>;
export type CreatePollInput = z.infer<typeof createPollSchema>;
export type UpdatePollInput = z.infer<typeof updatePollSchema>;
