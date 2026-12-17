import "server-only";
import type { AuthDeps } from "@/features/auth/server/deps";
import * as authRepo from "@/features/auth/server/repository";
import { hashSecret, newRecoveryCode } from "@/features/auth/server/secrets";
import { confirmPassword } from "@/features/auth/server/service";
import type { CurrentSession } from "@/features/auth/server/sessions";

export async function changePassword(
  deps: AuthDeps,
  { user, sessionId }: CurrentSession,
  input: { password: string; newPassword: string },
) {
  await confirmPassword(deps, user.username, input.password);
  const passwordHash = await hashSecret(input.newPassword);
  await deps.db.transaction(async (tx) => {
    await authRepo.updateCredentials(tx, user.id, { passwordHash }, deps.clock.now());
    await authRepo.deleteUserSessions(tx, user.id, sessionId);
  });
}

export async function regenerateRecoveryCode(
  deps: AuthDeps,
  { user }: CurrentSession,
  input: { password: string },
) {
  await confirmPassword(deps, user.username, input.password);
  const recoveryCode = newRecoveryCode();
  const recoveryCodeHash = await hashSecret(recoveryCode);
  await authRepo.updateCredentials(deps.db, user.id, { recoveryCodeHash }, deps.clock.now());
  return { recoveryCode };
}
