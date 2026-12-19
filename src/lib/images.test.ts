import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { config } from "@/config";

import { processPhoto } from "./images";

const rgb = { create: { width: 3000, height: 1500, channels: 3 as const, background: "gray" } };

/** A JPEG that carries a camera name and a GPS position, like one straight off a phone. */
const photoWithPrivateData = () =>
  sharp(rgb)
    .withExif({
      IFD0: { Make: "PhoneCo" },
      IFD3: { GPSLatitudeRef: "N", GPSLatitude: "13/1 45/1 0/1" },
    })
    .jpeg()
    .toBuffer();

describe("processPhoto", () => {
  it("makes a WebP of at most 2048 px and a 480 px thumbnail", async () => {
    const result = await processPhoto(await photoWithPrivateData());
    const full = await sharp(result.full).metadata();
    const thumb = await sharp(result.thumb).metadata();
    expect([full.format, full.width, full.height]).toEqual(["webp", 2048, 1024]);
    expect([thumb.format, thumb.width, thumb.height]).toEqual(["webp", 480, 240]);
    expect([result.width, result.height]).toEqual([2048, 1024]);
  });

  it("removes EXIF and GPS data", async () => {
    const input = await photoWithPrivateData();
    expect((await sharp(input).metadata()).exif).toBeDefined();
    const result = await processPhoto(input);
    for (const file of [result.full, result.thumb]) {
      const { exif, xmp, icc } = await sharp(file).metadata();
      expect([exif, xmp, icc]).toEqual([undefined, undefined, undefined]);
      expect(file.includes(Buffer.from("PhoneCo"))).toBe(false);
    }
  });

  it("stands a rotated photo upright before dropping the orientation", async () => {
    const sideways = await sharp({
      create: { width: 200, height: 100, channels: 3, background: "gray" },
    })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    const { width, height } = await processPhoto(sideways);
    expect([width, height]).toEqual([100, 200]);
  });

  it("does not make small photos bigger", async () => {
    const small = await sharp({
      create: { width: 100, height: 100, channels: 3, background: "gray" },
    })
      .png()
      .toBuffer();
    expect((await processPhoto(small)).width).toBe(100);
  });

  it("accepts PNG and WebP", async () => {
    await expect(processPhoto(await sharp(rgb).png().toBuffer())).resolves.toBeDefined();
    await expect(processPhoto(await sharp(rgb).webp().toBuffer())).resolves.toBeDefined();
  });

  it("rejects a tiny file that unpacks to far too many pixels", async () => {
    // A flat grey PNG of 110 megapixels is a few hundred KB, but would need hundreds of MB to open.
    const width = 11_000;
    const height = 10_000;
    const bomb = await sharp(Buffer.alloc(width * height), { raw: { width, height, channels: 1 } })
      .png({ compressionLevel: 9 })
      .toBuffer();
    expect(bomb.length).toBeLessThan(config.photo.maxUploadBytes);
    await expect(processPhoto(bomb)).rejects.toMatchObject({ code: "NOT_A_PHOTO" });
  });

  it("rejects a document, even one named like a photo", async () => {
    await expect(processPhoto(Buffer.from("%PDF-1.7 menu"))).rejects.toMatchObject({
      code: "NOT_A_PHOTO",
    });
  });

  it("rejects a file that starts like a JPEG but is not one", async () => {
    const broken = Buffer.concat([
      Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
      Buffer.from("not an image"),
    ]);
    await expect(processPhoto(broken)).rejects.toMatchObject({ code: "NOT_A_PHOTO" });
  });

  it("rejects HEIC with its own message", async () => {
    const heic = Buffer.concat([
      Buffer.from([0, 0, 0, 24]),
      Buffer.from("ftypheic"),
      Buffer.alloc(16),
    ]);
    await expect(processPhoto(heic)).rejects.toMatchObject({ code: "HEIC_REJECTED" });
  });

  it("rejects files over the size limit", async () => {
    const huge = Buffer.alloc(config.photo.maxUploadBytes + 1);
    await expect(processPhoto(huge)).rejects.toMatchObject({ code: "FILE_TOO_LARGE" });
  });
});
