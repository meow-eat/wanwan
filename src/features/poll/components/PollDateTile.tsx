/** "SAT–SUN" over "26–27", in front of an offered date. */
export function PollDateTile({ weekday, day }: { weekday: string; day: string }) {
  return (
    <span className="rounded-chip bg-cat-movie-bg text-cat-movie-fg flex w-16 flex-none flex-col items-center py-1">
      <span className="text-meta font-extrabold uppercase">{weekday}</span>
      <span className="text-card text-text font-extrabold">{day}</span>
    </span>
  );
}
