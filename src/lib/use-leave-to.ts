"use client";

import { useRouter } from "next/navigation";

/** After a save, go to `route` and re-read the server data so the page shows what was saved. */
export function useLeaveTo(route: string) {
  const router = useRouter();
  return () => {
    router.replace(route);
    router.refresh();
  };
}
