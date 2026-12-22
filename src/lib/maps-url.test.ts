import { describe, expect, it } from "vitest";

import { mapsSearchUrl } from "./maps-url";

describe("mapsSearchUrl", () => {
  it("escapes the text, Thai included", () => {
    expect(mapsSearchUrl("Shabu & Grill, อารีย์")).toBe(
      "https://www.google.com/maps/search/?api=1&query=Shabu%20%26%20Grill%2C%20%E0%B8%AD%E0%B8%B2%E0%B8%A3%E0%B8%B5%E0%B8%A2%E0%B9%8C",
    );
  });
});
