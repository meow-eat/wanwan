import { z } from "zod";

import { config } from "@/config";
import { specialDayKinds, specialDayRepeats } from "@/domain/enums";
import { isPlainDate } from "@/domain/plain-date";
import { updatedAtField } from "@/lib/updated-at";

/** Error messages are keys of `copy.fieldErrors`. */
const name = z
  .string("required")
  .trim()
  .min(1, "required")
  // Counted in characters, not UTF-16 units, so Thai and emoji are not counted twice.
  .refine((value) => [...value].length <= config.specialDay.nameMax, "specialDayNameLong");

const date = z
  .string("required")
  .refine(isPlainDate, "invalid")
  .refine(
    (value) => value >= config.specialDay.firstDate && value <= config.specialDay.lastDate,
    "dateOutOfRange",
  );

const kind = z.enum(specialDayKinds, "invalid");
const repeat = z.enum(specialDayRepeats, "invalid");

export const createSpecialDaySchema = z.object({ kind, name, date, repeat });

/** The kind is not here: it decides who owns the day, so it never changes (decisions/015). */
export const updateSpecialDaySchema = z
  .object({
    name: name.optional(),
    date: date.optional(),
    repeat: repeat.optional(),
    updatedAt: updatedAtField,
  })
  .refine(
    (value) => value.name !== undefined || value.date !== undefined || value.repeat !== undefined,
    "required",
  );

export type CreateSpecialDayInput = z.infer<typeof createSpecialDaySchema>;
export type UpdateSpecialDayInput = z.infer<typeof updateSpecialDaySchema>;
