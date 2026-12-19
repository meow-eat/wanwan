import "server-only";

import sharp, { type Sharp } from "sharp";

import { config } from "@/config";
import { sniffImage } from "@/domain/image-type";

import { AppError } from "./errors";

export type ProcessedImage = { full: Buffer; thumb: Buffer; width: number; height: number };

const { maxSide, thumbSide, maxUploadBytes } = config.photo;

const webpQuality = 80;

/**
 * A small PNG can unpack to hundreds of megapixels and use gigabytes of memory. The phone shrinks
 * photos first, so only a hand-made upload gets near this; the default of sharp is far higher.
 */
const maxInputPixels = 100_000_000;

/** `rotate()` applies the EXIF orientation first, because the metadata is dropped afterwards. */
const base = (input: Buffer) =>
  sharp(input, { failOn: "error", limitInputPixels: maxInputPixels }).rotate();

/** sharp writes no EXIF or GPS data unless asked to, so the output carries none. */
const asWebp = (pipeline: Sharp, side: number) =>
  pipeline
    .resize(side, side, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: webpQuality })
    .toBuffer({ resolveWithObject: true });

/** Checks the bytes, not the name, then makes the stored copy and the thumbnail. */
export async function processPhoto(input: Buffer): Promise<ProcessedImage> {
  if (input.length > maxUploadBytes) throw new AppError("FILE_TOO_LARGE");
  const kind = sniffImage(input);
  if (kind === "heic") throw new AppError("HEIC_REJECTED");
  if (kind === "unknown") throw new AppError("NOT_A_PHOTO");

  try {
    const full = await asWebp(base(input), maxSide);
    // From the stored copy, not the upload: it is already upright and at most `maxSide` px, so the
    // big original is opened once, and never twice at the same time.
    const thumb = await asWebp(sharp(full.data), thumbSide);
    return {
      full: full.data,
      thumb: thumb.data,
      width: full.info.width,
      height: full.info.height,
    };
  } catch {
    // The signature looked right but the file is damaged or not really an image.
    throw new AppError("NOT_A_PHOTO");
  }
}
