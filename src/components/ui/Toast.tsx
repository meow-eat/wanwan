"use client";

import { useEffect } from "react";

import { config } from "@/config";

export function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDone, config.toastMs);
    return () => clearTimeout(timer);
  }, [message, onDone]);

  return (
    <div
      role="status"
      className="bottom-nav pointer-events-none fixed inset-x-0 mb-4 flex justify-center px-4"
    >
      {message && (
        <span className="bg-text text-surface text-body rounded-full px-4 py-2.5 font-bold">
          {message}
        </span>
      )}
    </div>
  );
}
