import { copy } from "@/copy";
import { type CategoryColor, categoryColors } from "@/domain/enums";
import { cn } from "@/lib/cn";

import { categoryStyle } from "./category-style";

/** Native radios, so arrow keys work without extra code. */
export function CategoryColorPicker({
  name,
  value,
  onChange,
}: {
  name: string;
  value: CategoryColor;
  onChange: (color: CategoryColor) => void;
}) {
  return (
    <fieldset>
      <legend className="text-text-muted text-meta mb-1.5 font-extrabold tracking-wide uppercase">
        {copy.categories.color}
      </legend>
      <div className="flex gap-2.5">
        {categoryColors.map((color) => (
          <label key={color} className="flex">
            <input
              type="radio"
              name={name}
              value={color}
              checked={color === value}
              onChange={() => onChange(color)}
              aria-label={copy.categories.colors[color]}
              className="peer sr-only"
            />
            <span
              className={cn(
                "rounded-icon size-touch border-border peer-checked:outline-text peer-focus-visible:ring-accent cursor-pointer border peer-checked:outline-2 peer-checked:outline-offset-2 peer-focus-visible:ring-4",
                categoryStyle[color].swatch,
              )}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
