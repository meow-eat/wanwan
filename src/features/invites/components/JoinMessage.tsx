import Link from "next/link";

import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import type { MascotName } from "@/components/ui/Mascot";
import { copy } from "@/copy";
import { routes } from "@/routes";

type Props = { mascot: MascotName; title: string; body: string };

/** The invite pages that end here: expired, full, too many tries. */
export function JoinMessage({ mascot, title, body }: Props) {
  return (
    <EmptyState mascot={mascot} title={title} body={body}>
      <Link href={routes.groups} className={buttonClass()}>
        {copy.join.backToGroups}
      </Link>
    </EmptyState>
  );
}
