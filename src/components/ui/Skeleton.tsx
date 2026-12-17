import { cn } from "@/lib/cn";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("rounded-field bg-surface-tint animate-pulse", className)} />
  );
}
