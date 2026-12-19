import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { ProfileForm } from "@/features/account/components/ProfileForm";
import { requireUser } from "@/features/auth/server/current-user";
import { avatarSrc } from "@/features/avatar/avatar-src";
import { PhotoPicker } from "@/features/avatar/components/PhotoPicker";
import { routes } from "@/routes";

export const metadata = { title: copy.profile.title };

// Outside the (app) group on purpose: the design shows this as a task page, without the tab bar.
export default async function Page() {
  const user = await requireUser();
  return (
    <Screen>
      <PageHeader title={copy.profile.title} back={routes.settings} close />
      <div className="px-page flex flex-1 flex-col gap-4 pb-8">
        <PhotoPicker
          userId={user.id}
          nickname={user.nickname}
          src={avatarSrc(user.id, user.avatarVersion)}
        />
        <ProfileForm nickname={user.nickname} username={user.username} />
      </div>
    </Screen>
  );
}
