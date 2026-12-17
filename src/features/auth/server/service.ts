import "server-only";
import { config } from "@/config";
import { attemptsLeft } from "@/domain/rate-limit";
import { normalizeRecoveryCode } from "@/domain/recovery-code";
import { usernameCandidates } from "@/domain/username";
import { AppError } from "@/lib/errors";
import type { LoginInput, RecoverInput, SignupInput } from "../schema";
import type { AuthDeps } from "./deps";
import { rateLimited, takeAttempt } from "./limits";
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

async function usernameTaken(deps: AuthDeps, username: string) {
  const candidates = usernameCandidates(username, config.username.max);
  const taken = await repo.takenUsernames(deps.db, candidates);
  return new AppError("USERNAME_TAKEN", {
    suggestions: candidates.filter((c) => !taken.has(c)).slice(0, 2),
  });
}

export async function signup(deps: AuthDeps, input: SignupInput, meta: RequestMeta) {
  await assertHuman(deps, input.turnstileToken, meta.ip);
  if (await repo.findUserByUsername(deps.db, input.username)) {
    throw await usernameTaken(deps, input.username);
  }

  const recoveryCode = newRecoveryCode();
  const [passwordHash, recoveryCodeHash] = await Promise.all([
    hashSecret(input.password),
    hashSecret(recoveryCode),
  ]);
  const user = await repo.insertUser(deps.db, {
    username: input.username,
    nickname: input.nickname,
    timezone: input.timezone,
    passwordHash,
    recoveryCodeHash,
  });
  if (!user) throw await usernameTaken(deps, input.username);

  const cookie = await createSession(deps, user.id, meta.userAgent);
  return { recoveryCode, cookie };
}

export async function login(deps: AuthDeps, input: LoginInput, meta: RequestMeta) {
  await assertHuman(deps, input.turnstileToken, meta.ip);
  const { loginPerIp, loginPerUsername } = config.rateLimit;
  await takeAttempt(deps, keys.loginIp(meta.ip), loginPerIp);
  const attempt = await takeAttempt(deps, keys.loginUser(input.username), loginPerUsername);

  const user = await repo.findUserByUsername(deps.db, input.username);
  const matches = await verifySecret(user?.passwordHash ?? (await dummyHash()), input.password);
  if (!user || !matches) {
    const left = attemptsLeft(attempt.count, loginPerUsername.limit);
    if (left === 0) throw rateLimited(attempt.windowStart, loginPerUsername, deps.clock.now());
    throw new AppError("BAD_CREDENTIALS", { attemptsLeft: left });
  }

  // Only failures count against the limits.
  await repo.clearAttempts(deps.db, keys.loginUser(input.username));
  await repo.refundAttempt(deps.db, keys.loginIp(meta.ip));
  return { cookie: await createSession(deps, user.id, meta.userAgent) };
}

export async function recover(deps: AuthDeps, input: RecoverInput, meta: RequestMeta) {
  await assertHuman(deps, input.turnstileToken, meta.ip);
  await takeAttempt(deps, keys.recoverIp(meta.ip), config.rateLimit.recoverPerIp);
  await takeAttempt(deps, keys.recoverUser(input.username), config.rateLimit.recoverPerUsername);

  const user = await repo.findUserByUsername(deps.db, input.username);
  const matches = await verifySecret(
    user?.recoveryCodeHash ?? (await dummyHash()),
    normalizeRecoveryCode(input.recoveryCode),
  );
  if (!user || !matches) throw new AppError("BAD_RECOVERY");

  const recoveryCode = newRecoveryCode();
  const [passwordHash, recoveryCodeHash] = await Promise.all([
    hashSecret(input.newPassword),
    hashSecret(recoveryCode),
  ]);
  await deps.db.transaction(async (tx) => {
    await repo.updateCredentials(tx, user.id, { passwordHash, recoveryCodeHash }, deps.clock.now());
    await repo.deleteUserSessions(tx, user.id);
    await repo.clearAttempts(tx, keys.loginUser(input.username));
  });
  return { recoveryCode };
}

export async function logout(deps: AuthDeps, sessionId: string) {
  await repo.deleteSession(deps.db, sessionId);
}

/** Re-checks the password before a sensitive change, limited like a login. */
export async function confirmPassword(deps: AuthDeps, username: string, password: string) {
  const rule = config.rateLimit.loginPerUsername;
  await takeAttempt(deps, keys.loginUser(username), rule);
  const user = await repo.findUserByUsername(deps.db, username);
  if (!user || !(await verifySecret(user.passwordHash, password))) {
    throw new AppError("BAD_PASSWORD", { fields: { password: "wrongPassword" } });
  }
  await repo.clearAttempts(deps.db, keys.loginUser(username));
  return user;
}
