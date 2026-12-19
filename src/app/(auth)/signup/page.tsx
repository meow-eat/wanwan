import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { SignupForm } from "@/features/auth/components/SignupForm";
import { requireGuest } from "@/features/auth/server/current-user";
import { turnstileSiteKey } from "@/features/auth/server/site-key";
import { NEXT_PARAM, safeReturnPath } from "@/lib/return-path";

export const metadata = { title: copy.signup.title };

type Props = { searchParams: Promise<{ [NEXT_PARAM]?: string }> };

export default async function SignupPage({ searchParams }: Props) {
  await requireGuest();
  const next = safeReturnPath((await searchParams)[NEXT_PARAM]);
  return (
    <Screen>
      <SignupForm siteKey={turnstileSiteKey()} next={next} />
    </Screen>
  );
}
