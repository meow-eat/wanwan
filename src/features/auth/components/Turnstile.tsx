"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (element: HTMLElement, options: Record<string, unknown>) => string;
      remove: (id: string) => void;
    };
  }
}

/** `siteKey` empty means the check is switched off. A token works once, so bump `resetKey` to get a new one. */
export function Turnstile({ siteKey, resetKey }: { siteKey: string; resetKey: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState("");

  useEffect(() => {
    if (!ready || !ref.current || !window.turnstile) return;
    const id = window.turnstile.render(ref.current, {
      sitekey: siteKey,
      callback: setToken,
      "expired-callback": () => setToken(""),
      "response-field": false,
      size: "flexible",
      // Stays out of sight unless Cloudflare needs the person to do something.
      appearance: "interaction-only",
    });
    return () => {
      // A token works once; drop it so the next submit cannot send a spent one.
      setToken("");
      window.turnstile?.remove(id);
    };
  }, [ready, siteKey, resetKey]);

  if (!siteKey) return null;
  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
      />
      <div ref={ref} />
      <input type="hidden" name="turnstileToken" value={token} />
    </>
  );
}
