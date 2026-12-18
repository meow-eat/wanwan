import { CircleAlert } from "lucide-react";

import { iconSize } from "@/components/ui/icon-size";

export function Alert({ children }: { children: string }) {
  return (
    <div
      role="alert"
      className="rounded-field border-danger bg-danger-soft text-danger text-body flex items-start gap-2.5 border px-3.5 py-3 font-bold"
    >
      <CircleAlert size={iconSize.sm} aria-hidden className="mt-0.5 flex-none" />
      <span>{children}</span>
    </div>
  );
}
