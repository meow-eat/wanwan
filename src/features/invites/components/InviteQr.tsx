"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import { copy } from "@/copy";
import { color } from "@/lib/tokens";

/** Pixels of the generated image; CSS scales it down to the card. */
const QR_PIXELS = 480;
const QR_MARGIN = 2;

/** Drawn in the browser. The library is loaded only when a link has just been made. */
export function InviteQr({ url }: { url: string }) {
  const [image, setImage] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    void import("qrcode").then(async ({ default: QRCode }) => {
      const data = await QRCode.toDataURL(url, {
        width: QR_PIXELS,
        margin: QR_MARGIN,
        color: { dark: color("text"), light: color("surface") },
      });
      if (current) setImage(data);
    });
    return () => {
      current = false;
    };
  }, [url]);

  if (!image) return <div aria-hidden className="bg-surface-tint size-qr rounded-field" />;
  return (
    <Image
      src={image}
      alt={copy.invite.qrLabel}
      width={QR_PIXELS}
      height={QR_PIXELS}
      unoptimized
      className="size-qr"
    />
  );
}
