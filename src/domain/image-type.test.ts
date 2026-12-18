import { describe, expect, it } from "vitest";

import { sniffImage } from "./image-type";

const bytes = (...parts: (string | number[])[]) =>
  Uint8Array.from(
    parts.flatMap((part) =>
      typeof part === "string" ? [...part].map((c) => c.charCodeAt(0)) : part,
    ),
  );

describe("sniffImage", () => {
  it("knows the formats by their first bytes", () => {
    expect(sniffImage(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpeg");
    expect(sniffImage(bytes([0x89], "PNG\r\n"))).toBe("png");
    expect(sniffImage(bytes("RIFF", [0, 0, 0, 0], "WEBPVP8 "))).toBe("webp");
    expect(sniffImage(bytes([0, 0, 0, 24], "ftypheic"))).toBe("heic");
  });

  it("does not trust anything else", () => {
    expect(sniffImage(bytes("%PDF-1.7"))).toBe("unknown");
    expect(sniffImage(bytes([0, 0, 0, 24], "ftypmp42"))).toBe("unknown");
    expect(sniffImage(new Uint8Array())).toBe("unknown");
  });
});
