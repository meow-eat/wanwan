import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { SignupForm } from "@/features/auth/components/SignupForm";
import { requireGuest } from "@/features/auth/server/current-user";
import { turnstileSiteKey } from "@/features/auth/server/site-key";

export const metadata = { title: copy.signup.title };

export default async function SignupPage() {
  await requireGuest();
  return (
    <Screen>
      <SignupForm siteKey={turnstileSiteKey()} />
    </Screen>
  );
}
