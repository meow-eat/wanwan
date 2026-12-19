import "server-only";

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { env } from "./env";

/**
 * The only way the app touches uploaded files. Today it writes to disk; a later move to an
 * S3-compatible bucket only needs another implementation of this interface.
 */
export type Storage = {
  put(key: string, data: Uint8Array): Promise<void>;
  /** Returns null when there is no such file. */
  get(key: string): Promise<Buffer | null>;
  /** Deleting a file that is already gone is not an error. */
  delete(key: string): Promise<void>;
};

/** Keys are built by the app from ids it generated, never from user input. This is the backstop. */
const keyPattern = /^[a-z0-9-]+(\/[a-z0-9-]+)*(\.[a-z0-9]+)+$/;

function fileFor(root: string, key: string): string {
  if (!keyPattern.test(key)) throw new Error("Invalid storage key");
  const file = path.resolve(root, key);
  if (!file.startsWith(path.resolve(root) + path.sep)) throw new Error("Invalid storage key");
  return file;
}

export function diskStorage(root: string): Storage {
  return {
    async put(key, data) {
      const file = fileFor(root, key);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, data);
    },
    async get(key) {
      return readFile(fileFor(root, key)).catch((error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") return null;
        throw error;
      });
    },
    async delete(key) {
      await rm(fileFor(root, key), { force: true });
    },
  };
}

export const storage = (): Storage => diskStorage(env().UPLOAD_DIR);
