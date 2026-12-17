import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { ForgotForm } from "@/features/auth/components/ForgotForm";
import { requireGuest } from "@/features/auth/server/current-user";
import { turnstileSiteKey } from "@/features/auth/server/site-key";

export const metadata = { title: copy.forgot.title };

export default async function ForgotPage() {
  await requireGuest();
  return (
    <Screen>
      <ForgotForm siteKey={turnstileSiteKey()} />
    </Screen>
  );
}
