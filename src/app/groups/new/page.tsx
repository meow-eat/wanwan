import { Heart } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";
import { requireUser } from "@/features/auth/server/current-user";
import { GroupForm } from "@/features/groups/components/GroupForm";
import { routes } from "@/routes";

export const metadata = { title: copy.groups.newTitle };

export default async function NewGroupPage() {
  await requireUser();
  return (
    <Screen>
      <PageHeader title={copy.groups.newTitle} back={routes.groups} />
      <div className="px-page pb-8">
        <GroupForm />
        <p className="text-text-muted text-small mt-4 flex items-start gap-2 font-bold">
          <Heart size={iconSize.sm} aria-hidden className="text-accent mt-0.5 flex-none" />
          <span>
            {copy.groups.personHint.before}
            <Link href={routes.addPerson} className="text-accent font-extrabold underline">
              {copy.groups.personHint.link}
            </Link>
            {copy.groups.personHint.after}
          </span>
        </p>
      </div>
    </Screen>
  );
}
