import Link from "next/link";

import { Screen } from "@/components/layout/Screen";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { copy } from "@/copy";
import { routes } from "@/routes";

export default function NotFound() {
  return (
    <Screen>
      <EmptyState mascot="search" title={copy.notFound.title} body={copy.notFound.body}>
        <Link href={routes.home} className={buttonClass()}>
          {copy.common.goToToday}
        </Link>
        <Link href={routes.groups} className={buttonClass("secondary")}>
          {copy.common.openGroups}
        </Link>
      </EmptyState>
    </Screen>
  );
}
