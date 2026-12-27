/** "19" over "DEC", in front of a date. */
export function DateTile({ day, month }: { day: number | string; month: string }) {
  return (
    <span className="rounded-chip bg-cat-movie-bg text-cat-movie-fg flex w-11 flex-none flex-col items-center py-1">
      <span className="text-card font-extrabold">{day}</span>
      <span className="text-meta font-extrabold uppercase">{month}</span>
    </span>
  );
}
