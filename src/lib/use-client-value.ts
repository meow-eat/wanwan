"use client";

import { useSyncExternalStore } from "react";

const neverChanges = () => () => {};

/**
 * A value that only exists in the browser (session storage, the device time zone). The server and
 * the first hydration render use `serverValue`, so the two never disagree.
 */
export function useClientValue<T>(read: () => T, serverValue: T): T {
  return useSyncExternalStore(neverChanges, read, () => serverValue);
}
