import { PageHeader } from "@/components/layout/PageHeader";
import { copy } from "@/copy";
import { PasswordForm } from "@/features/account/components/PasswordForm";
import { requireUser } from "@/features/auth/server/current-user";
import { routes } from "@/routes";

export const metadata = { title: copy.security.passwordTitle };

export default async function Page() {
  await requireUser();
  return (
    <>
      <PageHeader title={copy.security.passwordTitle} back={routes.security} />
      <div className="px-page py-3">
        <PasswordForm />
      </div>
    </>
  );
}
