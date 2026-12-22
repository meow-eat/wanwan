"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

/** `storage` only fires in other tabs, so this tab tells itself. */
const CHANGED = "wanwan:stored-list";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

/** Private browsing can refuse storage; the list then stays empty instead of breaking the page. */
function read(key: string) {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

/** A small set of ids kept on this device. Empty on the server and during hydration. */
export function useStoredList(key: string) {
  const text = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => "",
  );
  const items = useMemo(() => new Set(text.split(",").filter(Boolean)), [text]);
  const toggle = useCallback(
    (item: string) => {
      const next = new Set(read(key).split(",").filter(Boolean));
      if (!next.delete(item)) next.add(item);
      try {
        window.localStorage.setItem(key, [...next].join(","));
      } catch {
        return;
      }
      window.dispatchEvent(new Event(CHANGED));
    },
    [key],
  );
  return { items, toggle };
}
