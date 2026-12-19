import { config } from "@/config";
import { requireSession } from "@/features/auth/server/request";
import {
  avatarDeps,
  removeAvatar,
  replaceAvatar,
  takeUploadAttempt,
} from "@/features/avatar/server/service";
import { readBodyWithin } from "@/lib/body-limit";
import { AppError } from "@/lib/errors";
import { route } from "@/lib/http";

/** A little room for the multipart envelope around the file. */
const envelopeBytes = 64 * 1024;

async function readUpload(request: Request): Promise<Buffer> {
  const body = await readBodyWithin(request, config.photo.maxUploadBytes + envelopeBytes);
  const form = await new Response(new Uint8Array(body), {
    headers: { "content-type": request.headers.get("content-type") ?? "" },
  })
    .formData()
    .catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new AppError("NOT_A_PHOTO");
  if (file.size > config.photo.maxUploadBytes) throw new AppError("FILE_TOO_LARGE");
  return Buffer.from(await file.arrayBuffer());
}

export const POST = route(async (request) => {
  const { user } = await requireSession(request);
  const deps = avatarDeps();
  await takeUploadAttempt(deps, user.id);
  return Response.json(await replaceAvatar(deps, user.id, await readUpload(request)));
});

export const DELETE = route(async (request) => {
  const { user } = await requireSession(request);
  await removeAvatar(avatarDeps(), user.id);
  return Response.json({ avatarVersion: null });
});
