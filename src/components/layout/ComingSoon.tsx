import Link from "next/link";

import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { copy } from "@/copy";
import { routes } from "@/routes";

import { Screen } from "./Screen";

export function ComingSoon() {
  return (
    <Screen>
      <EmptyState mascot="sleeping" title={copy.common.comingSoon} body={copy.soon.body}>
        <Link href={routes.home} className={buttonClass()}>
          {copy.common.goToToday}
        </Link>
      </EmptyState>
    </Screen>
  );
}
