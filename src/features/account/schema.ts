import { z } from "zod";

import { givenPassword, newPassword, nickname, timezone } from "@/features/auth/schema";

export const updateMeSchema = z
  .object({ nickname, timezone, timezoneAuto: z.boolean(), hideByDefault: z.boolean() })
  .partial()
  .refine((value) => Object.keys(value).length > 0, "required");

export const changePasswordSchema = z.object({ password: givenPassword, newPassword });
export const newRecoveryCodeSchema = z.object({ password: givenPassword });

export type UpdateMeInput = z.infer<typeof updateMeSchema>;
