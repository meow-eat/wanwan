import { PageHeader } from "@/components/layout/PageHeader";
import { copy } from "@/copy";
import { ProfileForm } from "@/features/account/components/ProfileForm";
import { requireUser } from "@/features/auth/server/current-user";
import { routes } from "@/routes";

export const metadata = { title: copy.profile.title };

export default async function Page() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title={copy.profile.title} back={routes.settings} />
      <div className="px-page py-3">
        <ProfileForm nickname={user.nickname} />
        <p className="text-text-muted text-small mt-4 text-center">{copy.profile.photoSoon}</p>
      </div>
    </>
  );
}
