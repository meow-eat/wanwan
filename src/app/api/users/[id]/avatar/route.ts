import { config } from "@/config";
import { requireSession } from "@/features/auth/server/request";
import { avatarDeps, readAvatar } from "@/features/avatar/server/service";
import { route } from "@/lib/http";

export const GET = route(async (request, { params }: { params: Promise<{ id: string }> }) => {
  const { user } = await requireSession(request);
  const size = new URL(request.url).searchParams.get("size") === "full" ? "full" : "thumb";
  const data = await readAvatar(avatarDeps(), user.id, (await params).id, size);
  return new Response(new Uint8Array(data), {
    headers: {
      "content-type": "image/webp",
      // Private to this browser. The URL changes with every new photo, so a day is safe.
      "cache-control": `private, max-age=${config.photo.avatarCacheSeconds}`,
      vary: "cookie",
      "x-content-type-options": "nosniff",
    },
  });
});
