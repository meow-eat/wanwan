import { z } from "zod";

import { config } from "@/config";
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

export const createGroupSchema = z.object({ name, color: color.default(groupColors[0]) });

export const updateGroupSchema = z
  .object({ name: name.optional(), color: color.optional(), updatedAt: updatedAtField })
  .refine((value) => value.name !== undefined || value.color !== undefined, "required");

export type CreateGroupInput = z.infer<typeof createGroupSchema>;
export type UpdateGroupInput = z.infer<typeof updateGroupSchema>;
