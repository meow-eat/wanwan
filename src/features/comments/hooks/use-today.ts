"use client";

import { useSyncExternalStore } from "react";

import type { PlainDate } from "@/domain/plain-date";
import { plainDateIn } from "@/domain/zoned-time";

const CHECK_MS = 60_000;

/** A page left open, or a PWA brought back, can be on another day than it was rendered on. */
function subscribe(check: () => void) {
  const timer = setInterval(check, CHECK_MS);
  document.addEventListener("visibilitychange", check);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", check);
  };
}

/** Today in the viewer's zone. The first render takes the server's, so the two never disagree. */
export function useToday(timeZone: string, serverToday: PlainDate) {
  return useSyncExternalStore(
    subscribe,
    () => plainDateIn(new Date(), timeZone),
    () => serverToday,
  );
}
