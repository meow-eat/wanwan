import Link from "next/link";

import { buttonClass } from "@/components/ui/Button";
import { Mascot, type MascotName } from "@/components/ui/Mascot";
import { copy } from "@/copy";
import { routes } from "@/routes";

type Props = { mascot: MascotName; title: string; body: string };

/** The invite pages that end here: expired, full, too many tries. */
export function JoinMessage({ mascot, title, body }: Props) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <Mascot name={mascot} size="empty" />
        <h1 className="text-title mt-3.5">{title}</h1>
        <p className="text-text-muted text-row mt-1.5">{body}</p>
      </div>
      <div className="px-page pt-2.5 pb-8">
        <Link href={routes.groups} className={buttonClass()}>
          {copy.join.backToGroups}
        </Link>
      </div>
    </div>
  );
}
