import "server-only";

import { config } from "@/config";
import { attemptsLeft } from "@/domain/rate-limit";
import { normalizeRecoveryCode } from "@/domain/recovery-code";
import { usernameCandidates } from "@/domain/username";
import { AppError } from "@/lib/errors";

import type { LoginInput, RecoverInput, SignupInput } from "../schema";
import type { AuthDeps } from "./deps";
import { rateLimited, recordFailure, type Rule, takeAttempt } from "./limits";
import * as repo from "./repository";
import { dummyHash, hashSecret, newRecoveryCode, verifySecret } from "./secrets";
import { createSession } from "./sessions";

export type RequestMeta = { ip: string; userAgent: string | null };

const keys = {
  loginUser: (username: string) => `login:user:${username}`,
  loginIp: (ip: string) => `login:ip:${ip}`,
  recoverUser: (username: string) => `recover:user:${username}`,
  recoverIp: (ip: string) => `recover:ip:${ip}`,
};

async function assertHuman(deps: AuthDeps, token: string, ip: string) {
  if (!(await deps.verifyHuman(token, ip))) throw new AppError("BOT_CHECK_FAILED");
}

type Limit = { key: string; rule: Rule };

/** A blocked username must not also use up the allowance of everyone behind the same address. */
async function takeBoth(deps: AuthDeps, ipLimit: Limit, userLimit: Limit) {
  const ipAttempt = await takeAttempt(deps, ipLimit.key, ipLimit.rule);
  try {
    return { ipAttempt, userAttempt: await takeAttempt(deps, userLimit.key, userLimit.rule) };
  } catch (error) {
    await repo.refundAttempt(deps.db, ipLimit.key);
    throw error;
  }
}

/**
 * Both attempts failed. The pause starts for whichever limit was just reached; the caller decides
 * which error to raise.
 */
async function recordBothFailures(
  deps: AuthDeps,
  ipLimit: Limit,
  userLimit: Limit,
  taken: Awaited<ReturnType<typeof takeBoth>>,
) {
  await recordFailure(deps, ipLimit.key, taken.ipAttempt, ipLimit.rule);
  const pausedAt = await recordFailure(deps, userLimit.key, taken.userAttempt, userLimit.rule);
  return { pausedAt, attemptsLeft: attemptsLeft(taken.userAttempt.count, userLimit.rule.limit) };
}

async function usernameTakenError(deps: AuthDeps, username: string) {
  const candidates = usernameCandidates(username, config.username.max);
  const taken = await repo.takenUsernames(deps.db, candidates);
  return new AppError("USERNAME_TAKEN", {
    suggestions: candidates.filter((c) => !taken.has(c)).slice(0, config.username.suggestions),
  });
}

export async function signup(deps: AuthDeps, input: SignupInput, meta: RequestMeta) {
  await assertHuman(deps, input.turnstileToken, meta.ip);
  if (await repo.findUserByUsername(deps.db, input.username)) {
    throw await usernameTakenError(deps, input.username);
  }

  const recoveryCode = newRecoveryCode();
  const [passwordHash, recoveryCodeHash] = await Promise.all([
    hashSecret(input.password),
    hashSecret(recoveryCode),
  ]);
  // One transaction: an account without a session would never be shown its recovery code.
  const cookie = await deps.db.transaction(async (tx) => {
    const user = await repo.insertUser(tx, {
      username: input.username,
      nickname: input.nickname,
      timezone: input.timezone,
      passwordHash,
      recoveryCodeHash,
    });
    return user ? createSession({ ...deps, db: tx }, user.id, meta.userAgent) : null;
  });
  if (!cookie) throw await usernameTakenError(deps, input.username);
  return { recoveryCode, cookie };
}

export async function login(deps: AuthDeps, input: LoginInput, meta: RequestMeta) {
  await assertHuman(deps, input.turnstileToken, meta.ip);
  const { loginPerIp, loginPerUsername } = config.rateLimit;
  const ipLimit = { key: keys.loginIp(meta.ip), rule: loginPerIp };
  const userLimit = { key: keys.loginUser(input.username), rule: loginPerUsername };
  const taken = await takeBoth(deps, ipLimit, userLimit);

  const user = await repo.findUserByUsername(deps.db, input.username);
  const matches = await verifySecret(user?.passwordHash ?? (await dummyHash()), input.password);
  if (!user || !matches) {
    const failed = await recordBothFailures(deps, ipLimit, userLimit, taken);
    if (failed.attemptsLeft === 0) {
      throw rateLimited(failed.pausedAt, loginPerUsername, deps.clock.now());
    }
    throw new AppError("BAD_CREDENTIALS", { attemptsLeft: failed.attemptsLeft });
  }

  // Only failures count against the limits.
  await repo.clearAttempts(deps.db, userLimit.key);
  await repo.refundAttempt(deps.db, ipLimit.key);
  return { cookie: await createSession(deps, user.id, meta.userAgent) };
}

export async function recover(deps: AuthDeps, input: RecoverInput, meta: RequestMeta) {
  await assertHuman(deps, input.turnstileToken, meta.ip);
  const { recoverPerIp, recoverPerUsername } = config.rateLimit;
  const ipLimit = { key: keys.recoverIp(meta.ip), rule: recoverPerIp };
  const userLimit = { key: keys.recoverUser(input.username), rule: recoverPerUsername };
  const taken = await takeBoth(deps, ipLimit, userLimit);

  const user = await repo.findUserByUsername(deps.db, input.username);
  const matches = await verifySecret(
    user?.recoveryCodeHash ?? (await dummyHash()),
    normalizeRecoveryCode(input.recoveryCode),
  );
  if (!user || !matches) {
    await recordBothFailures(deps, ipLimit, userLimit, taken);
    throw new AppError("BAD_RECOVERY");
  }

  const recoveryCode = newRecoveryCode();
  const [passwordHash, recoveryCodeHash] = await Promise.all([
    hashSecret(input.newPassword),
    hashSecret(recoveryCode),
  ]);
  await deps.db.transaction(async (tx) => {
    const used = await repo.consumeRecoveryCode(
      tx,
      user.id,
      user.recoveryCodeHash,
      { passwordHash, recoveryCodeHash },
      deps.clock.now(),
    );
    if (!used) throw new AppError("BAD_RECOVERY");
    await repo.deleteUserSessions(tx, user.id);
    // A new password also lifts a login pause, so the person can sign in right away.
    await repo.clearAttempts(tx, keys.loginUser(input.username));
  });
  return { recoveryCode };
}

export async function logout(deps: AuthDeps, sessionId: string) {
  await repo.deleteSession(deps.db, sessionId);
}

/**
 * Re-checks the password before a sensitive change. It shares the login allowance for this
 * username on purpose: a stolen session must not get extra password guesses.
 */
export async function confirmPassword(deps: AuthDeps, username: string, password: string) {
  const rule = config.rateLimit.loginPerUsername;
  const attempt = await takeAttempt(deps, keys.loginUser(username), rule);
  const user = await repo.findUserByUsername(deps.db, username);
  if (!user || !(await verifySecret(user.passwordHash, password))) {
    await recordFailure(deps, keys.loginUser(username), attempt, rule);
    throw new AppError("BAD_PASSWORD", { fields: { password: "wrongPassword" } });
  }
  await repo.clearAttempts(deps.db, keys.loginUser(username));
  return user;
}
