"use client";

import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from "react";

import { Toast } from "./Toast";

const ToastContext = createContext<(message: string) => void>(() => undefined);

/**
 * Lives in the app layout, so a toast outlives the component that asked for it. A button that
 * calls `router.refresh()` can be gone before its own toast shows (the restore banner is).
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const clear = useCallback(() => setMessage(null), []);
  const show = useMemo(() => setMessage, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <Toast message={message} onDone={clear} />
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
