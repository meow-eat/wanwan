import { copy } from "@/copy";
import { type GroupColor, groupColors } from "@/domain/enums";
import { cn } from "@/lib/cn";

import { groupColorClass } from "./colors";

/** Native radios, so arrow keys and form submission work without extra code. */
export function ColorPicker({ name, initial }: { name: string; initial: GroupColor }) {
  return (
    <fieldset>
      <legend className="text-text-muted text-meta mb-1.5 font-extrabold tracking-wide uppercase">
        {copy.groups.color}
      </legend>
      <div className="flex gap-2.5">
        {groupColors.map((color) => (
          <label key={color} className="flex">
            <input
              type="radio"
              name={name}
              value={color}
              defaultChecked={color === initial}
              aria-label={copy.groups.colors[color]}
              className="peer sr-only"
            />
            <span
              className={cn(
                "rounded-icon size-touch peer-checked:outline-text peer-focus-visible:ring-accent cursor-pointer peer-checked:outline-2 peer-checked:outline-offset-2 peer-focus-visible:ring-4",
                groupColorClass[color],
              )}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
