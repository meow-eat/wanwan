import type { ReactNode } from "react";

export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="bg-surface-pink text-accent-strong text-meta rounded-full px-2.5 py-1 font-extrabold whitespace-nowrap">
      {children}
    </span>
  );
}
