/** The heading of a required group of controls that no single `<label>` can name. */
export function GroupLabel({ id, children }: { id: string; children: string }) {
  return (
    <p id={id} className="text-text-muted text-meta font-extrabold tracking-wide uppercase">
      {children}
      <span aria-hidden className="text-danger ml-0.5">
        *
      </span>
    </p>
  );
}
