import { Skeleton } from "@/components/ui/Skeleton";
import { copy } from "@/copy";

export default function Loading() {
  return (
    <div role="status" aria-label={copy.common.loading} className="p-page flex flex-col gap-2.5">
      <Skeleton className="h-12 w-40" />
      <Skeleton className="h-24" />
      <Skeleton className="h-24" />
      <Skeleton className="h-24" />
    </div>
  );
}
