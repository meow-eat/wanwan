export type ImageKind = "jpeg" | "png" | "webp" | "heic" | "unknown";

const ascii = (bytes: Uint8Array, start: number, end: number) =>
  String.fromCharCode(...bytes.subarray(start, end));

/** Brands in the `ftyp` box that mean HEIC or HEIF. */
const heicBrands = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"]);

/**
 * What the bytes are, whatever the file name or the declared type says. A renamed document must
 * not pass as a photo, so the server never trusts the extension.
 */
export function sniffImage(bytes: Uint8Array): ImageKind {
  if (isJpeg(bytes)) return "jpeg";
  if (bytes[0] === 0x89 && ascii(bytes, 1, 4) === "PNG") return "png";
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") return "webp";
  if (ascii(bytes, 4, 8) === "ftyp" && heicBrands.has(ascii(bytes, 8, 12))) return "heic";
  return "unknown";
}

const isJpeg = (bytes: Uint8Array) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
