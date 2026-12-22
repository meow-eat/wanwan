import { z } from "zod";

import { config } from "@/config";
import { categoryColors } from "@/domain/enums";
import { fitsIn } from "@/lib/char-count";
import { updatedAtField } from "@/lib/updated-at";

/** Error messages are keys of `copy.fieldErrors`. */
const name = z
  .string("required")
  .trim()
  .min(1, "required")
  // Counted in characters, not UTF-16 units, so Thai and emoji are not counted twice.
  .refine(fitsIn(config.category.nameMax), "categoryNameLong");

const color = z.enum(categoryColors, "invalid");

/** No `groupId` means the person's own categories. */
const owner = z.object({ groupId: z.uuid("invalid").optional() });

export const listCategoriesSchema = owner;

export const createCategorySchema = owner.extend({ name, color });

export const updateCategorySchema = z
  .object({ name: name.optional(), color: color.optional(), updatedAt: updatedAtField })
  .refine((value) => value.name !== undefined || value.color !== undefined, "required");

export const reorderCategoriesSchema = owner.extend({
  ids: z.array(z.uuid("invalid")).max(config.category.maxPerOwner, "invalid"),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
