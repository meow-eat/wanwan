type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  title: string;
  hint: string;
};

/** A checkbox with a title and a line under it, the whole card tappable. */
export function CheckboxCard({ checked, onChange, title, hint }: Props) {
  return (
    <label className="rounded-field border-border-field flex cursor-pointer gap-3 border p-3.5">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-accent mt-0.5 size-5 flex-none"
      />
      <span>
        <span className="text-row block font-bold">{title}</span>
        <span className="text-text-muted text-meta block">{hint}</span>
      </span>
    </label>
  );
}
