import Link from "next/link";

import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { copy } from "@/copy";
import { systemClock } from "@/domain/clock";
import { formatToday } from "@/domain/timezone";
import { requireUser } from "@/features/auth/server/current-user";
import { avatarSrc } from "@/features/avatar/avatar-src";
import { routes } from "@/routes";

export default async function HomePage() {
  const user = await requireUser();
  const today = formatToday(systemClock.now(), user.timezone);

  return (
    <>
      <header className="px-page flex items-center justify-between gap-2.5 pt-4 pb-4">
        <div className="min-w-0">
          <p className="text-text-muted text-small truncate">{copy.home.greeting(user.nickname)}</p>
          <h1 className="text-title">{today}</h1>
        </div>
        <Link href={routes.settings} aria-label={copy.home.settings} className="rounded-full">
          <Avatar
            name={user.nickname}
            seed={user.id}
            src={avatarSrc(user.id, user.avatarVersion)}
          />
        </Link>
      </header>
      <EmptyState
        heading="h2"
        mascot="calendar"
        title={copy.home.emptyTitle}
        body={copy.home.emptyBody}
      />
    </>
  );
}
