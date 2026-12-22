import { Star } from "lucide-react";
import Link from "next/link";

import { iconSize } from "@/components/ui/icon-size";
import { cn } from "@/lib/cn";
import { routes } from "@/routes";

export function SpecialDayName({ name }: { name: string }) {
  return (
    <span className="text-body flex h-[19px] items-center gap-2 font-bold">
      <Star size={iconSize.sm} aria-hidden className="text-cal-special flex-none fill-current" />
      <span className="truncate">{name}</span>
    </span>
  );
}

type Props = { day: { id: string; name: string }; className?: string };

/** A special day as a line that opens it. */
export function SpecialDayLine({ day, className }: Props) {
  return (
    <Link
      href={routes.specialDay(day.id)}
      className={cn("min-h-touch flex items-center", className)}
    >
      <SpecialDayName name={day.name} />
    </Link>
  );
}
