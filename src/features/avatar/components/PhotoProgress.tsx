type Props = { label: string; sizes: string | null };

/** The step the photo is in and the size change. Text only: neither step reports real progress. */
export function PhotoProgress({ label, sizes }: Props) {
  return (
    <div
      role="status"
      className="bg-surface-tint rounded-card flex w-full flex-col items-center gap-1 px-4 py-3"
    >
      <b className="text-accent-strong text-small font-extrabold">{label}</b>
      {sizes && <span className="text-accent-strong text-meta font-bold">{sizes}</span>}
    </div>
  );
}
