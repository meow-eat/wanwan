import { cn } from "@/lib/cn";

export type ChoiceOption<T extends string> = {
  value: T;
  label: string;
  /** The chip's own colours (a category or group colour). Without it the chip is neutral grey. */
  tint?: string;
};

type Props<T extends string> = {
  name: string;
  label: string;
  options: readonly ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** One row that scrolls sideways, as the design does for categories. */
  scroll?: boolean;
  /** Tapping the picked chip again picks nothing: `onChange` gets `clearedValue`. */
  clearedValue?: T;
};

const NEUTRAL = "bg-surface-muted text-text";

/** The tappable area around a pill; it is taller than the pill so the touch target stays 44px. */
const labelClass = "relative flex min-h-touch flex-none items-center";

/**
 * The look of one chip, as in the design: a pill in its own colour. The picked one gets an outline
 * in its own text colour, the others an invisible outline so nothing shifts when you tap.
 */
function chipClass(picked: boolean, tint = NEUTRAL) {
  return cn(
    "text-body peer-focus-visible:ring-accent flex cursor-pointer items-center rounded-full border-2 px-3.5 py-2 font-bold whitespace-nowrap peer-focus-visible:ring-4",
    tint,
    picked ? "border-current font-extrabold" : "border-transparent",
  );
}

/** One choice out of a few, as chips. Native radios, so arrow keys and screen readers work. */
export function ChoiceChips<T extends string>(props: Props<T>) {
  const { name, label, options, value, onChange, scroll, clearedValue } = props;
  return (
    // A fieldset will not shrink below its content unless told to, which let the scrolling row widen the page.
    <fieldset className="min-w-0">
      <legend className="text-text-muted text-meta mb-1.5 font-extrabold tracking-wide uppercase">
        {label}
      </legend>
      <div
        className={cn("flex gap-x-2", scroll ? "-mx-page px-page overflow-x-auto" : "flex-wrap")}
      >
        {options.map((option) => (
          <label key={option.value} className={labelClass}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              // A radio only fires `change` when it becomes checked, so a second tap needs a click.
              onClick={() => {
                if (clearedValue !== undefined && option.value === value) onChange(clearedValue);
              }}
              className="peer sr-only"
            />
            <span className={chipClass(option.value === value, option.tint)}>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
