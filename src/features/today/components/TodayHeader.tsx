import { CalendarDays } from "lucide-react";
import Link from "next/link";

import { Avatar } from "@/components/ui/Avatar";
import { iconSize } from "@/components/ui/icon-size";
import { IconLink } from "@/components/ui/IconButton";
import { copy } from "@/copy";
import { avatarSrc } from "@/features/avatar/avatar-src";
import { routes } from "@/routes";

type Props = {
  user: { id: string; nickname: string; avatarVersion: string | null };
  /** The day shown, which the calendar opens on. */
  date: string;
  /** The day as written under the greeting ("Wed, Dec 16"). */
  day: string;
};

/** Greeting, the day, the calendar button and the profile picture that opens Settings. */
export function TodayHeader({ user, date, day }: Props) {
  return (
    <header className="px-page flex items-center justify-between gap-2.5 pt-4 pb-1.5">
      <div className="min-w-0">
        <p className="text-text-muted text-small truncate">{copy.home.greeting(user.nickname)}</p>
        <h1 className="text-title">{day}</h1>
      </div>
      <div className="flex flex-none items-center gap-2">
        <IconLink href={routes.calendar("week", date)} label={copy.calendar.open}>
          <CalendarDays size={iconSize.md} aria-hidden />
        </IconLink>
        <Link href={routes.settings} aria-label={copy.home.settings} className="rounded-full">
          <Avatar
            name={user.nickname}
            seed={user.id}
            src={avatarSrc(user.id, user.avatarVersion)}
          />
        </Link>
      </div>
    </header>
  );
}
