import "server-only";

import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

import { wordlist } from "@scure/bip39/wordlists/english.js";
import argon2 from "argon2";

import { config } from "@/config";
import { generateRecoveryWords } from "@/domain/recovery-code";

export function hashSecret(value: string): Promise<string> {
  return argon2.hash(value, { type: argon2.argon2id, ...config.argon2 });
}

export function verifySecret(hash: string, value: string): Promise<boolean> {
  return argon2.verify(hash, value);
}

let dummy: Promise<string> | undefined;

/** Verified against when the user does not exist, so response time does not reveal it. */
export function dummyHash(): Promise<string> {
  dummy ??= hashSecret(randomBytes(32).toString("hex"));
  return dummy;
}

export function newRecoveryCode(): string {
  // 11 bits per word from a 2048-word list; the word count in `config` sets the strength.
  return generateRecoveryWords(wordlist, config.recovery.words, (max) => randomInt(max)).join(" ");
}

export function newSessionToken(): string {
  return randomBytes(config.session.tokenBytes).toString("base64url");
}

/** Secrets that must not be recoverable from the database (sessions, invite links) store this. */
export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Only this hash is stored, so a leaked database cannot be used to sign in. */
export function sessionIdFor(token: string): string {
  return sha256Hex(token);
}

function sign(token: string, secret: string): string {
  return createHmac("sha256", secret).update(token).digest("base64url");
}

export function signToken(token: string, secret: string): string {
  return `${token}.${sign(token, secret)}`;
}

export function unsignToken(value: string, secret: string): string | null {
  const [token, signature] = value.split(".");
  if (!token || !signature) return null;
  const expected = Buffer.from(sign(token, secret));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual) ? token : null;
}
