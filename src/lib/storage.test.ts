import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { diskStorage, type Storage } from "./storage";

let root: string;
let files: Storage;

beforeAll(async () => {
  root = await mkdtemp(path.join(tmpdir(), "wanwan-storage-"));
  files = diskStorage(root);
});
afterAll(() => rm(root, { recursive: true, force: true }));

describe("disk storage", () => {
  it("puts, gets and deletes a file", async () => {
    await files.put("avatars/a-1/b-2.webp", Buffer.from("hello"));
    expect((await files.get("avatars/a-1/b-2.webp"))?.toString()).toBe("hello");
    await files.delete("avatars/a-1/b-2.webp");
    expect(await files.get("avatars/a-1/b-2.webp")).toBeNull();
  });

  it("does not mind deleting a file that is already gone", async () => {
    await expect(files.delete("avatars/none/none.webp")).resolves.toBeUndefined();
  });

  it.each([
    "../escape.webp",
    "avatars/../../escape.webp",
    "/etc/passwd.txt",
    "a//b.webp",
    "A.webp",
    "no-extension",
  ])("refuses the key %s", async (key) => {
    await expect(files.put(key, Buffer.from("x"))).rejects.toThrow("Invalid storage key");
    await expect(files.get(key)).rejects.toThrow("Invalid storage key");
    await expect(files.delete(key)).rejects.toThrow("Invalid storage key");
    expect(await readdir(path.dirname(root))).not.toContain("escape.webp");
  });
});
