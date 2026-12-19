import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { StoredRecoveryCode } from "@/features/auth/components/StoredRecoveryCode";
import { requireUser } from "@/features/auth/server/current-user";
import { NEXT_PARAM, safeReturnPath } from "@/lib/return-path";

export const metadata = { title: copy.recovery.title };

type Props = { searchParams: Promise<{ [NEXT_PARAM]?: string }> };

export default async function RecoveryCodePage({ searchParams }: Props) {
  await requireUser();
  const next = safeReturnPath((await searchParams)[NEXT_PARAM]);
  return (
    <Screen>
      <StoredRecoveryCode next={next} />
    </Screen>
  );
}
