import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { config } from "@/config";
import { copy } from "@/copy";
import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import { formatDay } from "@/domain/timezone";
import { requireUser } from "@/features/auth/server/current-user";
import { RestoreGroupButton } from "@/features/groups/components/RestoreGroupButton";
import { listArchivedGroups } from "@/features/groups/server/service";
import { routes } from "@/routes";

export const metadata = { title: copy.groups.deletedTitle };

export default async function DeletedGroupsPage() {
  const user = await requireUser();
  const groups = await listArchivedGroups(getDb(), user.id, systemClock.now());
  const t = copy.groups;

  return (
    <>
      <PageHeader title={t.deletedTitle} back={routes.settings} />
      <div className="px-page flex flex-1 flex-col pb-6">
        {groups.length === 0 ? (
          <EmptyState
            heading="h2"
            mascot="sleeping"
            title={t.deletedEmptyTitle}
            body={t.deletedEmptyBody}
          />
        ) : (
          <>
            <p className="text-text-muted text-small mb-3">
              {t.deletedHint(config.group.archiveDays)}
            </p>
            <ul className="flex flex-col gap-2.5">
              {groups.map((group) => {
                const until = group.purgeAfter ? formatDay(group.purgeAfter, user.timezone) : "";
                const isOwner = group.role === "owner";
                return (
                  <li key={group.id}>
                    <Card className="flex flex-col gap-2.5 p-3.5">
                      <Link href={routes.group(group.id)} className="block">
                        <b className="text-card block font-extrabold break-words">{group.name}</b>
                        <span className="text-text-muted text-small">
                          {isOwner ? t.restorableUntil(until) : t.readableUntil(until)}
                        </span>
                      </Link>
                      {isOwner && <RestoreGroupButton groupId={group.id} />}
                    </Card>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </>
  );
}
