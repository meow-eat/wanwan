import { ChevronRight, HeartHandshake } from "lucide-react";
import Link from "next/link";

import { Avatar } from "@/components/ui/Avatar";
import { Chip } from "@/components/ui/Chip";
import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";
import { cn } from "@/lib/cn";
import { routes } from "@/routes";

import type { MyPerson } from "../server/service";

const cardClass = "rounded-card bg-surface flex items-center gap-3 border p-3.5";

/** The My person entry on Groups: add one, wait for the link to be used, or open the person. */
export function MyPersonCard({ mine }: { mine: MyPerson }) {
  if (mine.state === "active") {
    const { person } = mine;
    return (
      <Link href={routes.myPerson} className={cn(cardClass, "border-border")}>
        <Avatar name={person.displayName} seed={person.userId} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <b className="text-card font-extrabold break-words">{person.displayName}</b>
            <Chip>{copy.myPerson.chip}</Chip>
          </span>
          <span className="text-text-muted text-small block">
            {copy.myPerson.groupsBody(person.displayName)}
          </span>
        </span>
        <ChevronRight size={iconSize.sm} aria-hidden className="text-text-faint flex-none" />
      </Link>
    );
  }
  const pending = mine.state === "pending";
  return (
    <Link href={routes.addPerson} className={cn(cardClass, "border-border-dashed border-dashed")}>
      <HeartHandshake size={iconSize.lg} aria-hidden className="text-accent flex-none" />
      <span className="flex-1">
        <b className="text-card block font-extrabold">
          {pending ? copy.myPerson.pendingTitle : copy.groups.addPersonTitle}
        </b>
        <span className="text-text-muted text-small block">
          {pending ? copy.myPerson.pendingBody : copy.groups.addPersonBody}
        </span>
      </span>
      <ChevronRight size={iconSize.sm} aria-hidden className="text-text-faint flex-none" />
    </Link>
  );
}
