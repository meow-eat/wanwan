import { z } from "zod";

import { config } from "@/config";

const allowedDays: readonly number[] = config.invite.expiryDays;

/** Error messages are keys of `copy.fieldErrors`. */
export const createInviteSchema = z.object({
  expiresInDays: z
    .number("invalid")
    .refine((days) => allowedDays.includes(days), "invalid")
    .default(config.invite.defaultExpiryDays),
});

export type CreateInviteInput = z.infer<typeof createInviteSchema>;

/** 16 random bytes in base64url. Anything else cannot be a token we made. */
export const inviteTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{22}$/);
