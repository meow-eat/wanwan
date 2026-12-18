import { z } from "zod";

import { config } from "@/config";
import { groupColors } from "@/domain/enums";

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
  .object({ name, color })
  .partial()
  .refine((value) => Object.keys(value).length > 0, "required");

export type CreateGroupInput = z.infer<typeof createGroupSchema>;
export type UpdateGroupInput = z.infer<typeof updateGroupSchema>;
