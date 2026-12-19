import { AppError } from "./errors";

/**
 * Reads the request body but stops as soon as it is over `maxBytes`. `Content-Length` is only a
 * hint: a chunked request has none, and `formData()` would read all of it into memory first.
 */
export async function readBodyWithin(request: Request, maxBytes: number): Promise<Uint8Array> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxBytes) throw new AppError("FILE_TOO_LARGE");
  const chunks: Uint8Array[] = [];
  let total = 0;
  const reader = request.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new AppError("FILE_TOO_LARGE");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
