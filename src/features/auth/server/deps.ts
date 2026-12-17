import "server-only";
import { getDb, type Db } from "@/db/client";
import { systemClock, type Clock } from "@/domain/clock";
import { env } from "@/lib/env";
import { turnstileVerifier, type VerifyHuman } from "./turnstile";

export type AuthDeps = {
  db: Db;
  clock: Clock;
  verifyHuman: VerifyHuman;
  sessionSecret: string;
};

export function authDeps(): AuthDeps {
  const { TURNSTILE_ENABLED, TURNSTILE_SECRET, SESSION_SECRET } = env();
  return {
    db: getDb(),
    clock: systemClock,
    verifyHuman: TURNSTILE_ENABLED ? turnstileVerifier(TURNSTILE_SECRET) : async () => true,
    sessionSecret: SESSION_SECRET,
  };
}
