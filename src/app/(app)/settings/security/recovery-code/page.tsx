import { PageHeader } from "@/components/layout/PageHeader";
import { copy } from "@/copy";
import { NewRecoveryCodeForm } from "@/features/account/components/NewRecoveryCodeForm";
import { requireUser } from "@/features/auth/server/current-user";
import { routes } from "@/routes";

export const metadata = { title: copy.security.codeTitle };

export default async function Page() {
  await requireUser();
  return (
    <>
      <PageHeader title={copy.security.codeTitle} back={routes.security} />
      <div className="px-page py-3">
        <NewRecoveryCodeForm />
      </div>
    </>
  );
}
