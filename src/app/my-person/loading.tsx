import { Skeleton } from "@/components/ui/Skeleton";
import { copy } from "@/copy";

export default function Loading() {
  return (
    <div role="status" aria-label={copy.common.loading} className="p-page flex flex-col gap-3">
      <Skeleton className="h-10 w-40" />
      <Skeleton className="h-24" />
      <Skeleton className="h-40" />
    </div>
  );
}
