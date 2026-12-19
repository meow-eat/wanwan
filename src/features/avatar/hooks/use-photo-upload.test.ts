import { describe, expect, it } from "vitest";

import { config } from "@/config";
import { copy } from "@/copy";

import { refusal } from "./use-photo-upload";

const file = (name: string, type: string, size = 10) =>
  new File([new Uint8Array(size)], name, { type });

describe("refusal", () => {
  it("lets a photo and a file with no type through", () => {
    expect(refusal(file("a.jpg", "image/jpeg"))).toBeUndefined();
    expect(refusal(file("a", ""))).toBeUndefined();
  });

  it("tells HEIC owners what to do instead of saying it is not a photo", () => {
    expect(refusal(file("a.heic", "image/heic"))).toBe(copy.photo.heic);
    expect(refusal(file("a.heif", "image/heif"))).toBe(copy.photo.heic);
    expect(refusal(file("IMG_001.HEIC", ""))).toBe(copy.photo.heic);
  });

  it("names other files that are not photos, and refuses big ones", () => {
    expect(refusal(file("a.pdf", "application/pdf"))).toBe(copy.photo.notAPhotoNamed("a.pdf"));
    expect(refusal(file("a.jpg", "image/jpeg", config.photo.maxUploadBytes + 1))).toBe(
      copy.photo.tooLarge,
    );
  });
});
