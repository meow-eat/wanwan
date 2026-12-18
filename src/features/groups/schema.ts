import { z } from "zod";

import { config } from "@/config";
import { unpairWord } from "@/copy/my-person";
import { groupColors } from "@/domain/enums";
import { updatedAtField } from "@/lib/updated-at";

/** Error messages are keys of `copy.fieldErrors`. */
const name = z
  .string("required")
  .trim()
  .min(1, "required")
  // Counted in characters, not UTF-16 units, so emoji are not counted twice.
  .refine((value) => [...value].length <= config.group.nameMax, "groupNameLong");

const color = z.enum(groupColors, "invalid");

/** The private name for My person. Empty clears it, so their profile name shows again. */
const partnerNickname = z
  .string("invalid")
  .trim()
  .refine((value) => [...value].length <= config.nickname.max, "nicknameLong")
  .transform((value) => value || null);

export const createGroupSchema = z.object({ name, color: color.default(groupColors[0]) });

/**
 * `updatedAt` guards the shared name only; a colour is the member's own, so a colour-only save
 * does not need it.
 */
export const updateGroupSchema = z
  .object({
    name: name.optional(),
    color: color.optional(),
    partnerNickname: partnerNickname.optional(),
    updatedAt: updatedAtField.optional(),
  })
  .refine(
    (value) =>
      value.name !== undefined || value.color !== undefined || value.partnerNickname !== undefined,
    "required",
  )
  .refine((value) => value.name === undefined || value.updatedAt !== undefined, {
    error: "required",
    path: ["updatedAt"],
  });

export type CreateGroupInput = z.infer<typeof createGroupSchema>;
export type UpdateGroupInput = z.infer<typeof updateGroupSchema>;

/** Typed to confirm removing My person. Case does not matter. */
export const unpairSchema = z.object({
  confirm: z
    .string("invalid")
    .trim()
    .refine((value) => value.toUpperCase() === unpairWord, "invalid"),
});

/** The body of DELETE: friends groups send none, My person sends the word (checked by the service). */
export const removeGroupSchema = z.object({ confirm: z.string().optional() });

/** `{ kind: "duo" }` starts My person; anything else is a friends group. */
export const startDuoSchema = z.object({ kind: z.literal("duo") });

export const postGroupSchema = z.union([startDuoSchema, createGroupSchema]);
