// Runs the production build the same way the Docker image does (used by e2e).
import { cpSync } from "node:fs";

cpSync(".next/static", ".next/standalone/.next/static", { recursive: true });
cpSync("public", ".next/standalone/public", { recursive: true });
await import("../.next/standalone/server.js");
