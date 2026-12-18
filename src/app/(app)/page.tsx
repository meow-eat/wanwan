import Link from "next/link";

import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { copy } from "@/copy";
import { requireUser } from "@/features/auth/server/current-user";
import { routes } from "@/routes";

export default async function HomePage() {
  const user = await requireUser();
  const today = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: user.timezone,
  }).format(new Date());

  return (
    <>
      <header className="px-page flex items-center justify-between gap-2.5 pt-4 pb-4">
        <div className="min-w-0">
          <p className="text-text-muted text-small truncate">{copy.home.greeting(user.nickname)}</p>
          <h1 className="text-title">{today}</h1>
        </div>
        <Link href={routes.settings} aria-label={copy.home.settings} className="rounded-full">
          <Avatar name={user.nickname} seed={user.id} />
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
