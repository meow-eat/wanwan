import type { LucideIcon } from "lucide-react";

import { iconSize } from "@/components/ui/icon-size";
import { fieldClass } from "@/components/ui/Input";
import { copy } from "@/copy";
import { cn } from "@/lib/cn";

type Props = { name: string; label: string; icon?: LucideIcon };

/** A field the design draws whose feature comes later: switched off, and it says so. */
export function SoonField({ name, label, icon: Icon }: Props) {
  return (
    <div>
      <label
        htmlFor={name}
        className="text-text-muted text-meta mb-1.5 block font-extrabold tracking-wide uppercase"
      >
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            size={iconSize.sm}
            aria-hidden
            className="text-text-faint pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
          />
        )}
        <input
          id={name}
          disabled
          placeholder={copy.todos.soon}
          className={cn(fieldClass, "disabled:opacity-70", Icon && "pl-10")}
        />
      </div>
    </div>
  );
}
