import { constants } from "node:fs";
import { access, mkdir, statfs } from "node:fs/promises";

import { sql } from "drizzle-orm";

import { config } from "@/config";
import { getDb } from "@/db/client";
import { diskUsedPercent } from "@/domain/disk";
import { env } from "@/lib/env";
import { route } from "@/lib/http";

export const dynamic = "force-dynamic";

async function checkDisk() {
  // Uploads in the database: there is no disk of ours to run out of.
  if (env().STORAGE_DRIVER === "database") return { status: "skipped" };
  const dir = env().UPLOAD_DIR;
  await mkdir(dir, { recursive: true });
  await access(dir, constants.W_OK);
  const stats = await statfs(dir);
  const usedPercent = diskUsedPercent(stats.blocks, stats.bavail);
  return { status: usedPercent >= config.health.diskWarnPercent ? "warn" : "ok", usedPercent };
}

export const GET = route(async () => {
  const [db, disk] = await Promise.all([
    getDb()
      .execute(sql`select 1`)
      .then(
        () => ({ status: "ok" }),
        () => ({ status: "error" }),
      ),
    checkDisk().catch(() => ({ status: "error" })),
  ]);
  // A nearly full disk is reported but does not mark the app as down.
  const down = db.status === "error" || disk.status === "error";
  return Response.json({ status: down ? "error" : "ok", db, disk }, { status: down ? 503 : 200 });
});
