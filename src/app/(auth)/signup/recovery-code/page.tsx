import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { StoredRecoveryCode } from "@/features/auth/components/StoredRecoveryCode";
import { requireUser } from "@/features/auth/server/current-user";

export const metadata = { title: copy.recovery.title };

export default async function RecoveryCodePage() {
  await requireUser();
  return (
    <Screen>
      <StoredRecoveryCode />
    </Screen>
  );
}
