type Props = { label: string; sizes: string | null };

/** The step the photo is in, as on the design's upload tiles: a label, a bar and the size change. */
export function PhotoProgress({ label, sizes }: Props) {
  return (
    <div
      role="status"
      className="bg-surface-tint rounded-card flex w-full flex-col items-center gap-1.5 px-4 py-3"
    >
      <b className="text-accent-strong text-small font-extrabold">{label}</b>
      <span aria-hidden className="bg-border h-1.5 w-full max-w-40 rounded-full">
        <span className="bg-primary block h-full w-2/3 animate-pulse rounded-full" />
      </span>
      {sizes && <span className="text-accent-strong text-meta font-bold">{sizes}</span>}
    </div>
  );
}
