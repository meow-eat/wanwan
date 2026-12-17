import { PageHeader } from "@/components/layout/PageHeader";
import { copy } from "@/copy";
import { TimezoneForm } from "@/features/account/components/TimezoneForm";
import { requireUser } from "@/features/auth/server/current-user";
import { routes } from "@/routes";

export const metadata = { title: copy.timezone.title };

export default async function Page() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title={copy.timezone.title} back={routes.settings} />
      <div className="px-page py-3">
        <TimezoneForm saved={user.timezone} auto={user.timezoneAuto} />
      </div>
    </>
  );
}
