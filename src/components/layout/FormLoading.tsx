import { Skeleton } from "@/components/ui/Skeleton";
import { copy } from "@/copy";

/** What a form or detail page shows while its data loads: a title bar and one tall block. */
export function FormLoading() {
  return (
    <div role="status" aria-label={copy.common.loading} className="p-page flex flex-col gap-3">
      <Skeleton className="h-10 w-40" />
      <Skeleton className="h-64" />
    </div>
  );
}
