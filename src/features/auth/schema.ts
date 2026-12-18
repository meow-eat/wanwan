import { z } from "zod";

import { config } from "@/config";
import { isValidTimezone } from "@/domain/timezone";

/** Error messages are keys of `copy.fieldErrors`. */
const username = z
  .string("required")
  .trim()
  .toLowerCase()
  .min(1, "required")
  .min(config.username.min, "usernameFormat")
  .max(config.username.max, "usernameFormat")
  .regex(config.username.pattern, "usernameFormat");

export const newPassword = z
  .string("required")
  .min(config.password.min, "passwordShort")
  .max(config.password.max, "passwordLong");

/** For checking an existing password: no rules beyond a sane size. */
export const givenPassword = z
  .string("required")
  .min(1, "required")
  .max(config.password.max, "passwordLong");

export const nickname = z
  .string("required")
  .trim()
  .min(1, "required")
  .max(config.nickname.max, "nicknameLong");

export const timezone = z
  .string("timezone")
  .max(config.timezone.maxLength, "timezone")
  .refine(isValidTimezone, "timezone");

const turnstileToken = z.string().max(config.turnstile.tokenMaxLength).default("");

export const signupSchema = z.object({
  nickname,
  username,
  password: newPassword,
  timezone: timezone.catch(config.timezone.fallback),
  turnstileToken,
});

export const loginSchema = z.object({
  username,
  password: givenPassword,
  turnstileToken,
});

export const recoverSchema = z.object({
  username,
  recoveryCode: z
    .string("required")
    .trim()
    .min(1, "required")
    .max(config.recovery.inputMaxLength, "invalid"),
  newPassword,
  turnstileToken,
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RecoverInput = z.infer<typeof recoverSchema>;
