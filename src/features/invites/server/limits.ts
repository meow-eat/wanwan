import "server-only";

import { config } from "@/config";
import type { Db } from "@/db/client";
import type { Clock } from "@/domain/clock";
import { rateLimited } from "@/features/auth/server/limits";
import { countAttempt, findAttempt } from "@/features/auth/server/repository";
import { UNKNOWN_IP } from "@/lib/http";

const keyFor = (ip: string) => `join:ip:${ip}`;

/**
 * Without a trusted IP header every visitor is `UNKNOWN_IP`. The strict per-address limit would
 * then let a few junk requests lock everyone out of valid links, so they share a looser one
 * (docs/decisions/006).
 */
const ruleFor = (ip: string) =>
  ip === UNKNOWN_IP ? config.rateLimit.badInviteTokenShared : config.rateLimit.badInviteTokenPerIp;

type Deps = { db: Db; clock: Clock };

/** Throws RATE_LIMITED once an address has used up its bad tries in the window. */
export async function assertNotBlocked({ db, clock }: Deps, ip: string) {
  const rule = ruleFor(ip);
  const row = await findAttempt(db, keyFor(ip));
  const now = clock.now();
  if (!row || row.count < rule.limit) return;
  if (row.windowStart.getTime() + rule.windowSeconds * 1000 <= now.getTime()) return;
  throw rateLimited(row.windowStart, rule, now);
}

/** Only unknown, expired or revoked tokens count; a good link never uses up the allowance. */
export async function recordBadToken({ db, clock }: Deps, ip: string) {
  await countAttempt(db, keyFor(ip), ruleFor(ip).windowSeconds, clock.now());
}
