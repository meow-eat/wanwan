import { recoverSchema } from "@/features/auth/schema";
import { authDeps } from "@/features/auth/server/deps";
import { requestMeta } from "@/features/auth/server/request";
import { recover } from "@/features/auth/server/service";
import { readJson, route } from "@/lib/http";

export const POST = route(async (request) => {
  const input = await readJson(request, recoverSchema);
  return Response.json(await recover(authDeps(), input, requestMeta(request)));
});
