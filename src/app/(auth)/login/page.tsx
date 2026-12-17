import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { requireGuest } from "@/features/auth/server/current-user";
import { turnstileSiteKey } from "@/features/auth/server/site-key";

export const metadata = { title: copy.login.title };

export default async function LoginPage() {
  await requireGuest();
  return (
    <Screen className="justify-center px-auth py-8">
      <LoginForm siteKey={turnstileSiteKey()} />
    </Screen>
  );
}
