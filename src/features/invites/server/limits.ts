import "server-only";

import { config } from "@/config";
import type { Db } from "@/db/client";
import type { Clock } from "@/domain/clock";
import { rateLimited } from "@/features/auth/server/limits";
import { countAttempt, findAttempt } from "@/features/auth/server/repository";
import { UNKNOWN_IP } from "@/lib/http";

const rule = config.rateLimit.badInviteTokenPerIp;
const keyFor = (ip: string) => `join:ip:${ip}`;

type Deps = { db: Db; clock: Clock };

/**
 * Without a trusted IP header every visitor is `UNKNOWN_IP`, so one shared allowance would let a
 * few junk requests lock everyone out of valid links. The limit is skipped then (docs/decisions/006).
 */
const isCounted = (ip: string) => ip !== UNKNOWN_IP;

/** Throws RATE_LIMITED once an address has used up its bad tries in the window. */
export async function assertNotBlocked({ db, clock }: Deps, ip: string) {
  if (!isCounted(ip)) return;
  const row = await findAttempt(db, keyFor(ip));
  const now = clock.now();
  if (!row || row.count < rule.limit) return;
  if (row.windowStart.getTime() + rule.windowSeconds * 1000 <= now.getTime()) return;
  throw rateLimited(row.windowStart, rule, now);
}

/** Only unknown, expired or revoked tokens count; a good link never uses up the allowance. */
export async function recordBadToken({ db, clock }: Deps, ip: string) {
  if (!isCounted(ip)) return;
  await countAttempt(db, keyFor(ip), rule.windowSeconds, clock.now());
}
