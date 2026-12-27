import { cn } from "@/lib/cn";

/** "SAT–SUN" over "26–27", in front of an offered date. */
export function PollDateTile({
  weekday,
  day,
  soft,
  className,
}: {
  weekday: string;
  day: string;
  /** The quieter tile of the vote page, where pink marks the leading date. */
  soft?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "rounded-chip flex w-16 flex-none flex-col items-center py-1",
        soft ? "bg-surface-soft text-text-muted" : "bg-surface-pink text-accent-strong",
        className,
      )}
    >
      {/* Smaller than any text token, so that "SAT–SUN" keeps a margin inside the tile. */}
      <span className="text-[0.625rem] font-extrabold uppercase">{weekday}</span>
      <span className="text-card text-text font-extrabold">{day}</span>
    </span>
  );
}
