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

/** Base64url writes 4 characters for every 3 bytes and no padding. */
const tokenLength = Math.ceil((config.invite.tokenBytes * 4) / 3);

/** Anything that is not this long and in this alphabet cannot be a token we made. */
export const inviteTokenSchema = z.string().regex(new RegExp(`^[A-Za-z0-9_-]{${tokenLength}}$`));
