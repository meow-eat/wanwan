import "@fontsource/fredoka/500.css";
import "@fontsource/fredoka/600.css";
import "@fontsource/mitr/500.css";
import "@fontsource/noto-sans-thai/400.css";
import "@fontsource/noto-sans-thai/600.css";
import "@fontsource/noto-sans-thai/700.css";
import "@fontsource/nunito/400.css";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/800.css";
import "./globals.css";

import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import type { ReactNode } from "react";

import { ToastProvider } from "@/components/ui/ToastProvider";
import { copy } from "@/copy";
import { color } from "@/lib/tokens";

export const metadata: Metadata = {
  title: copy.appName,
  description: copy.tagline,
  icons: { icon: "/icons/favicon.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: color("bg"),
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // A page built ahead of time has no nonce on its scripts, and the policy would block them.
  await connection();
  return (
    <html lang="en">
      {/* Extensions such as Grammarly add attributes to body before React loads. */}
      <body suppressHydrationWarning>
        {/* Up here so a message survives leaving a page for one in another layout. */}
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
