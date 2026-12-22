import { afterAll, describe, expect, it } from "vitest";

import { databaseStorage } from "@/lib/storage";
import { testAppDatabaseUrl } from "@/test/env";

import { createDb } from "./client";

// As the app role, so a missing grant on the table fails here and not on the live host.
const { db, pool } = createDb(testAppDatabaseUrl);
const files = databaseStorage(db);

afterAll(() => pool.end());

describe("database storage", () => {
  it("puts, replaces, gets and deletes a file", async () => {
    await files.put("avatars/a-1/b-2.webp", Buffer.from("hello"));
    await files.put("avatars/a-1/b-2.webp", new Uint8Array([0, 255, 1]));
    expect(await files.get("avatars/a-1/b-2.webp")).toEqual(Buffer.from([0, 255, 1]));
    await files.delete("avatars/a-1/b-2.webp");
    expect(await files.get("avatars/a-1/b-2.webp")).toBeNull();
  });

  it("does not mind deleting a file that is already gone", async () => {
    await expect(files.delete("avatars/none/none.webp")).resolves.toBeUndefined();
  });

  it("refuses a key the app would not make", async () => {
    await expect(files.put("../escape.webp", Buffer.from("x"))).rejects.toThrow(
      "Invalid storage key",
    );
  });
});
