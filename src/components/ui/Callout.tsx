import type { ReactNode } from "react";

/** A quiet note that reassures rather than warns; Alert is for errors. */
export function Callout({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-field bg-info-soft text-info-text text-body px-3 py-2.5 font-bold">
      {children}
    </div>
  );
}
