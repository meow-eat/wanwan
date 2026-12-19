import { existsSync, readdirSync } from "node:fs";
import { rm } from "node:fs/promises";
import path from "node:path";

import { eq } from "drizzle-orm";
import sharp from "sharp";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { DELETE as deleteMine, POST as postMine } from "@/app/api/me/avatar/route";
import { GET as getAvatar } from "@/app/api/users/[id]/avatar/route";
import { config } from "@/config";
import { groupMembers, groups, rateLimits, users } from "@/db/schema";
import { avatarVersion } from "@/domain/avatar-version";
import { getGroup, listGroups } from "@/features/groups/server/service";
import { env } from "@/lib/env";
import { owner, truncate } from "@/test/owner-db";
import { ORIGIN, signUp } from "@/test/sign-up";

import { avatarSrc } from "../avatar-src";
import { fullKey, thumbKey } from "./keys";
import { avatarDeps, replaceAvatar } from "./service";

const uploadsRoot = () => path.resolve(env().UPLOAD_DIR);
const onDisk = (key: string) => existsSync(path.join(uploadsRoot(), key));

const jpeg = (width = 600, height = 400) =>
  sharp({ create: { width, height, channels: 3, background: "gray" } })
    .jpeg()
    .toBuffer();

function postPhoto(cookie: string, data: Buffer | string, name = "avatar.jpg") {
  const form = new FormData();
  form.set("file", new File([new Uint8Array(Buffer.from(data))], name));
  return postMine(
    new Request(`${ORIGIN}/api/me/avatar`, {
      method: "POST",
      headers: { origin: ORIGIN, cookie },
      body: form,
    }),
  );
}

const fetchAvatar = (viewerCookie: string | undefined, id: string, query = "") =>
  getAvatar(
    new Request(`${ORIGIN}/api/users/${id}/avatar${query}`, {
      headers: viewerCookie ? { cookie: viewerCookie } : {},
    }),
    {
      params: Promise.resolve({ id }),
    },
  );

async function avatarPathOf(id: string) {
  const [row] = await owner.db
    .select({ path: users.avatarPath })
    .from(users)
    .where(eq(users.id, id));
  return row!.path;
}

let pim: Awaited<ReturnType<typeof signUp>>;
let nook: Awaited<ReturnType<typeof signUp>>;
let stranger: Awaited<ReturnType<typeof signUp>>;

beforeEach(async () => {
  await truncate("users, rate_limits");
  [pim, nook, stranger] = [await signUp("pim"), await signUp("nook"), await signUp("stranger")];
});

afterAll(async () => {
  await truncate("users, rate_limits");
  await rm(path.join(uploadsRoot(), "avatars"), { recursive: true, force: true });
});

describe("uploading", () => {
  it("stores a WebP and a thumbnail, and points the user at them", async () => {
    const response = await postPhoto(pim.cookie, await jpeg());
    expect(response.status).toBe(200);
    const base = (await avatarPathOf(pim.id))!;
    // The answer carries the version only; the storage path stays on the server.
    expect(await response.json()).toEqual({ avatarVersion: avatarVersion(base) });
    expect(base).toContain(`avatars/${pim.id}/`);
    expect(onDisk(fullKey(base))).toBe(true);
    expect(onDisk(thumbKey(base))).toBe(true);
  });

  it("deletes the old files when the photo is replaced", async () => {
    await postPhoto(pim.cookie, await jpeg());
    const first = (await avatarPathOf(pim.id))!;
    await postPhoto(pim.cookie, await jpeg());
    const second = (await avatarPathOf(pim.id))!;
    expect(second).not.toBe(first);
    expect([onDisk(fullKey(first)), onDisk(thumbKey(first))]).toEqual([false, false]);
    expect([onDisk(fullKey(second)), onDisk(thumbKey(second))]).toEqual([true, true]);
  });

  it("deletes the files and clears the path when the photo is removed", async () => {
    await postPhoto(pim.cookie, await jpeg());
    const base = (await avatarPathOf(pim.id))!;
    const response = await deleteMine(
      new Request(`${ORIGIN}/api/me/avatar`, {
        method: "DELETE",
        headers: { origin: ORIGIN, cookie: pim.cookie },
      }),
    );
    expect(response.status).toBe(200);
    expect(await avatarPathOf(pim.id)).toBeNull();
    expect([onDisk(fullKey(base)), onDisk(thumbKey(base))]).toEqual([false, false]);
    expect((await fetchAvatar(pim.cookie, pim.id)).status).toBe(404);
  });

  it("rejects a renamed non-image and keeps the current photo", async () => {
    await postPhoto(pim.cookie, await jpeg());
    const before = await avatarPathOf(pim.id);
    const response = await postPhoto(pim.cookie, "%PDF-1.7 menu", "menu.jpg");
    expect([response.status, (await response.json()).error.code]).toEqual([415, "NOT_A_PHOTO"]);
    expect(await avatarPathOf(pim.id)).toBe(before);
  });

  it("rejects HEIC with its own code", async () => {
    const heic = Buffer.concat([
      Buffer.from([0, 0, 0, 24]),
      Buffer.from("ftypheic"),
      Buffer.alloc(16),
    ]);
    const response = await postPhoto(pim.cookie, heic, "IMG_1.heic");
    expect([response.status, (await response.json()).error.code]).toEqual([415, "HEIC_REJECTED"]);
  });

  it("rejects a file over 25 MB", async () => {
    const response = await postPhoto(pim.cookie, Buffer.alloc(config.photo.maxUploadBytes + 1));
    expect([response.status, (await response.json()).error.code]).toEqual([413, "FILE_TOO_LARGE"]);
  });

  it("stops reading a body that is too big even with no Content-Length", async () => {
    const chunk = new Uint8Array(1024 * 1024);
    let sent = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        sent += 1;
        controller.enqueue(chunk);
        if (sent > 60) controller.close();
      },
    });
    const response = await postMine(
      new Request(`${ORIGIN}/api/me/avatar`, {
        method: "POST",
        headers: {
          origin: ORIGIN,
          cookie: pim.cookie,
          "content-type": "multipart/form-data; boundary=x",
        },
        body,
        duplex: "half",
      } as RequestInit),
    );
    expect([response.status, (await response.json()).error.code]).toEqual([413, "FILE_TOO_LARGE"]);
    expect(sent).toBeLessThan(60);
  });

  it("leaves no file behind when the thumbnail cannot be written", async () => {
    const deps = avatarDeps();
    const failing = {
      ...deps,
      storage: {
        ...deps.storage,
        put: async (key: string, data: Buffer) => {
          if (key.endsWith(".thumb.webp")) throw new Error("disk full");
          return deps.storage.put(key, data);
        },
      },
    };
    await expect(replaceAvatar(failing, pim.id, await jpeg())).rejects.toThrow("disk full");
    expect(await avatarPathOf(pim.id)).toBeNull();
    const dir = path.join(uploadsRoot(), "avatars", pim.id);
    expect(existsSync(dir) ? readdirSync(dir) : []).toEqual([]);
  });

  it("needs a session and a file", async () => {
    expect((await postPhoto("", await jpeg())).status).toBe(401);
    const empty = await postMine(
      new Request(`${ORIGIN}/api/me/avatar`, {
        method: "POST",
        headers: { origin: ORIGIN, cookie: pim.cookie },
        body: "{}",
      }),
    );
    expect(empty.status).toBe(415);
  });

  it("answers 429 after 60 uploads in an hour", async () => {
    const { limit, windowSeconds } = config.photo.uploadLimit;
    await owner.db
      .insert(rateLimits)
      .values({ key: `upload:${pim.id}`, count: limit, windowStart: new Date() });
    const response = await postPhoto(pim.cookie, await jpeg());
    expect(response.status).toBe(429);
    expect((await response.json()).error.retryAfterMinutes).toBeLessThanOrEqual(windowSeconds / 60);
  });
});

describe("who can fetch an avatar", () => {
  let groupId: string;
  beforeEach(async () => {
    await postPhoto(pim.cookie, await jpeg(3000, 2000));
    const [group] = await owner.db
      .insert(groups)
      .values({ kind: "friends", name: "Crew", ownerId: nook.id })
      .returning({ id: groups.id });
    groupId = group!.id;
    await owner.db.insert(groupMembers).values([
      { groupId: group!.id, userId: nook.id, role: "owner" },
      { groupId: group!.id, userId: pim.id },
    ]);
  });

  it("serves it to the owner of the photo", async () => {
    const response = await fetchAvatar(pim.cookie, pim.id);
    expect([response.status, response.headers.get("content-type")]).toEqual([200, "image/webp"]);
    expect(response.headers.get("cache-control")).toBe("private, no-cache");
    expect((await sharp(Buffer.from(await response.arrayBuffer())).metadata()).width).toBe(
      config.photo.thumbSide,
    );
  });

  it("answers 304 to a browser that already has this photo, but 404 once access is gone", async () => {
    const first = await fetchAvatar(nook.cookie, pim.id);
    const etag = first.headers.get("etag")!;
    const again = await getAvatar(
      new Request(`${ORIGIN}/api/users/${pim.id}/avatar`, {
        headers: { cookie: nook.cookie, "if-none-match": etag },
      }),
      { params: Promise.resolve({ id: pim.id }) },
    );
    expect(again.status).toBe(304);
    await owner.db
      .update(groupMembers)
      .set({ leftAt: new Date() })
      .where(eq(groupMembers.userId, nook.id));
    const removed = await getAvatar(
      new Request(`${ORIGIN}/api/users/${pim.id}/avatar`, {
        headers: { cookie: nook.cookie, "if-none-match": etag },
      }),
      { params: Promise.resolve({ id: pim.id }) },
    );
    expect(removed.status).toBe(404);
  });

  it("serves the full size when asked", async () => {
    const response = await fetchAvatar(nook.cookie, pim.id, "?size=full");
    expect((await sharp(Buffer.from(await response.arrayBuffer())).metadata()).width).toBe(
      config.photo.maxSide,
    );
  });

  it("serves it to a current member of a shared group", async () => {
    expect((await fetchAvatar(nook.cookie, pim.id)).status).toBe(200);
  });

  it("shows only the photo version, never the storage path, to members only", async () => {
    const { db } = avatarDeps();
    const now = new Date("2027-01-01T00:00:00Z");
    const detail = await getGroup(db, nook.id, groupId, now);
    const version = avatarVersion((await avatarPathOf(pim.id))!);
    const member = detail.members.find((m) => m.userId === pim.id);
    expect(member?.avatarVersion).toBe(version);
    const { groups: listed } = await listGroups(db, nook.id, now);
    const preview = listed[0]?.preview.find((m) => m.userId === pim.id);
    expect(preview?.avatarVersion).toBe(version);
    expect(JSON.stringify([detail, listed])).not.toContain("avatars/");
    await expect(getGroup(db, stranger.id, groupId, now)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("answers 404 to someone who shares no group, like a person with no photo", async () => {
    const hidden = await fetchAvatar(stranger.cookie, pim.id);
    const noPhoto = await fetchAvatar(nook.cookie, stranger.id);
    expect(hidden.status).toBe(404);
    expect(await hidden.json()).toEqual(await noPhoto.json());
  });

  it("answers 404 once either person has left the group", async () => {
    await owner.db
      .update(groupMembers)
      .set({ leftAt: new Date() })
      .where(eq(groupMembers.userId, pim.id));
    expect((await fetchAvatar(nook.cookie, pim.id)).status).toBe(404);
    expect((await fetchAvatar(pim.cookie, pim.id)).status).toBe(200);
  });

  it("answers 404 for an id that is not an id, and 401 without a session", async () => {
    expect((await fetchAvatar(pim.cookie, "not-an-id")).status).toBe(404);
    expect((await fetchAvatar(undefined, pim.id)).status).toBe(401);
  });
});

describe("avatarSrc", () => {
  it("is empty without a photo and changes with each new photo", () => {
    expect(avatarSrc("u1", null)).toBeUndefined();
    expect(avatarSrc("u1", "v1")).toBe("/api/users/u1/avatar?v=v1");
    expect(avatarSrc("u1", "v2")).not.toBe(avatarSrc("u1", "v1"));
  });
});
