import {
  Bell,
  Cake,
  Globe,
  Heart,
  Image as ImageIcon,
  Lock,
  Tag,
  Trash2,
  Wallet,
} from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";
import { Avatar } from "@/components/ui/Avatar";
import { Card, SectionTitle } from "@/components/ui/Card";
import { ListRow } from "@/components/ui/ListRow";
import { copy } from "@/copy";
import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import { timezoneCity } from "@/domain/timezone";
import { HideByDefaultRow } from "@/features/account/components/HideByDefaultRow";
import { LogoutRow } from "@/features/account/components/LogoutRow";
import { requireUser } from "@/features/auth/server/current-user";
import { avatarSrc } from "@/features/avatar/avatar-src";
import { getMyPerson } from "@/features/duo/server/service";
import { routes } from "@/routes";

export const metadata = { title: copy.settings.title };

export default async function SettingsPage() {
  const user = await requireUser();
  const myPerson = await getMyPerson(getDb(), user.id, systemClock.now());
  const city = timezoneCity(user.timezone);
  const t = copy.settings;

  return (
    <>
      <PageHeader title={t.title} back={routes.home} />
      <div className="px-page pb-6">
        <Link
          href={routes.editProfile}
          className="rounded-card border-border bg-surface mt-1.5 flex items-center gap-3 border p-3.5"
        >
          <Avatar
            name={user.nickname}
            seed={user.id}
            src={avatarSrc(user.id, user.avatarVersion)}
          />
          <span className="min-w-0 flex-1">
            <b className="text-card block truncate font-extrabold">{user.nickname}</b>
            <span className="text-text-muted text-small">{t.timeSuffix(city)}</span>
          </span>
          <span className="text-accent text-small font-extrabold">{t.editProfile}</span>
        </Link>

        <SectionTitle>{t.privacy}</SectionTitle>
        <Card>
          <HideByDefaultRow initial={user.hideByDefault} />
        </Card>

        <SectionTitle>{t.app}</SectionTitle>
        <Card>
          <ListRow
            icon={Globe}
            title={t.timezone}
            value={user.timezoneAuto ? t.device(city) : city}
            href={routes.timezone}
          />
          <ListRow icon={Bell} title={t.notifications} soon />
          <ListRow icon={Tag} title={t.categories} href={routes.categories} />
          <ListRow icon={Cake} title={t.specialDays} href={routes.specialDays} />
          <ListRow
            icon={Heart}
            title={t.myPerson}
            value={myPerson.state === "active" ? myPerson.person.displayName : undefined}
            href={myPerson.state === "active" ? routes.myPerson : routes.addPerson}
          />
          <ListRow icon={Wallet} title={t.getPaid} soon />
        </Card>

        <SectionTitle>{t.account}</SectionTitle>
        <Card>
          <ListRow icon={Lock} title={t.security} value={t.securityValue} href={routes.security} />
          <ListRow icon={Trash2} title={t.deletedGroups} href={routes.deletedGroups} />
          <ListRow icon={ImageIcon} title={t.install} soon />
          <LogoutRow />
        </Card>
      </div>
    </>
  );
}
