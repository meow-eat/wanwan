/** "SAT–SUN" over "26–27", in front of an offered date. */
export function PollDateTile({ weekday, day }: { weekday: string; day: string }) {
  return (
    <span className="rounded-chip bg-surface-pink text-accent-strong flex w-16 flex-none flex-col items-center py-1">
      {/* Smaller than any text token, so that "SAT–SUN" keeps a margin inside the tile. */}
      <span className="text-[0.625rem] font-extrabold uppercase">{weekday}</span>
      <span className="text-card text-text font-extrabold">{day}</span>
    </span>
  );
}
