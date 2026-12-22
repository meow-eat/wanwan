import "server-only";

import type { Db } from "@/db/client";
import { requireSession } from "@/features/auth/server/request";
import { route } from "@/lib/http";

import type { PlanViewer } from "./service";

type Context = { params: Promise<{ id: string }> };
type Action = (db: Db, viewer: PlanViewer, id: string, now: Date) => Promise<object>;

/** Preview and Apply differ only in what they run. */
export const planAction = (run: Action) =>
  route(async (request, { params }: Context) => {
    const { deps, user } = await requireSession(request);
    const { id } = await params;
    return Response.json({ summary: await run(deps.db, user, id, deps.clock.now()) });
  });
