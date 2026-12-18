import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { requireGuest } from "@/features/auth/server/current-user";
import { turnstileSiteKey } from "@/features/auth/server/site-key";
import { NEXT_PARAM, safeReturnPath } from "@/lib/return-path";

export const metadata = { title: copy.login.title };

type Props = { searchParams: Promise<{ [NEXT_PARAM]?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  await requireGuest();
  const next = safeReturnPath((await searchParams)[NEXT_PARAM]);
  return (
    <Screen className="justify-center px-auth py-8">
      <LoginForm siteKey={turnstileSiteKey()} next={next} />
    </Screen>
  );
}
