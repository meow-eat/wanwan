import { Screen } from "@/components/layout/Screen";
import { Skeleton } from "@/components/ui/Skeleton";
import { copy } from "@/copy";

/** Same shape as the join preview, so the page does not jump when the group arrives. */
export default function Loading() {
  return (
    <Screen>
      <div
        role="status"
        aria-label={copy.common.loading}
        className="px-page flex flex-1 flex-col items-center justify-center gap-3"
      >
        <Skeleton className="size-32 rounded-full" />
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-20 w-full" />
      </div>
    </Screen>
  );
}
