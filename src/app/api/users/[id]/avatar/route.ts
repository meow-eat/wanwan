import { requireSession } from "@/features/auth/server/request";
import { avatarDeps, readAvatar } from "@/features/avatar/server/service";
import { route } from "@/lib/http";

export const GET = route(async (request, { params }: { params: Promise<{ id: string }> }) => {
  const { user } = await requireSession(request);
  const size = new URL(request.url).searchParams.get("size") === "full" ? "full" : "thumb";
  const { etag, data } = await readAvatar(
    avatarDeps(),
    user.id,
    (await params).id,
    size,
    request.headers.get("if-none-match"),
  );
  const headers = {
    etag,
    // Kept in this browser only, but checked on every use: who may see a photo can change.
    "cache-control": "private, no-cache",
    vary: "cookie",
  };
  if (!data) return new Response(null, { status: 304, headers });
  return new Response(new Uint8Array(data), {
    headers: { ...headers, "content-type": "image/webp", "x-content-type-options": "nosniff" },
  });
});
