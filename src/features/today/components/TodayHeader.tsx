import Link from "next/link";

import { Avatar } from "@/components/ui/Avatar";
import { copy } from "@/copy";
import { avatarSrc } from "@/features/avatar/avatar-src";
import { routes } from "@/routes";

type Props = {
  user: { id: string; nickname: string; avatarVersion: string | null };
  /** The day as written under the greeting ("Wed, Dec 16"). */
  day: string;
};

/** Greeting, the day and the profile picture that opens Settings. */
export function TodayHeader({ user, day }: Props) {
  return (
    <header className="px-page flex items-center justify-between gap-2.5 pt-4 pb-4">
      <div className="min-w-0">
        <p className="text-text-muted text-small truncate">{copy.home.greeting(user.nickname)}</p>
        <h1 className="text-title">{day}</h1>
      </div>
      <Link href={routes.settings} aria-label={copy.home.settings} className="rounded-full">
        <Avatar name={user.nickname} seed={user.id} src={avatarSrc(user.id, user.avatarVersion)} />
      </Link>
    </header>
  );
}
