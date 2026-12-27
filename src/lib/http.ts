import type { z } from "zod";

import { env } from "./env";
import { AppError, type FieldErrorKey } from "./errors";
import { logger, stackFrames } from "./logger";

/** `Args` carries the route context that Next passes to dynamic segments. */
type Handler<Args extends unknown[]> = (request: Request, ...args: Args) => Promise<Response>;

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function assertSameOrigin(request: Request): void {
  if (SAFE_METHODS.has(request.method)) return;
  if (request.headers.get("origin") !== new URL(env().APP_URL).origin) {
    throw new AppError("BAD_ORIGIN");
  }
}

function errorResponse(error: AppError): Response {
  return Response.json({ error: { code: error.code, ...error.details } }, { status: error.status });
}

/** The one place where errors become HTTP responses. Also applies the CSRF origin check. */
export function route<Args extends unknown[]>(handler: Handler<Args>): Handler<Args> {
  return async (request, ...args) => {
    try {
      assertSameOrigin(request);
      return await handler(request, ...args);
    } catch (error) {
      if (error instanceof AppError) return errorResponse(error);
      const { name, message, stack } = error instanceof Error ? error : new Error("Unknown");
      logger.error({
        name,
        stack: stackFrames(stack, message),
        path: new URL(request.url).pathname,
      });
      return errorResponse(new AppError("INTERNAL"));
    }
  };
}

function parseBody<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
  const result = schema.safeParse(body);
  if (result.success) return result.data;

  const fields: Record<string, FieldErrorKey> = {};
  for (const issue of result.error.issues) {
    // Schema messages are keys of `copy.fieldErrors` (see the schemas).
    fields[String(issue.path[0] ?? "form")] ??= issue.message as FieldErrorKey;
  }
  throw new AppError("VALIDATION", { fields });
}

export async function readJson<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.infer<T>> {
  return parseBody(schema, await request.json().catch(() => null));
}

/** For one path that takes two shapes: the body with `marker` in it is read by `marked`. */
export async function readJsonEither<A extends z.ZodType, B extends z.ZodType>(
  request: Request,
  marker: string,
  marked: A,
  plain: B,
): Promise<{ marked: true; data: z.infer<A> } | { marked: false; data: z.infer<B> }> {
  const body: unknown = await request.json().catch(() => null);
  if (typeof body === "object" && body !== null && marker in body) {
    return { marked: true, data: parseBody(marked, body) };
  }
  return { marked: false, data: parseBody(plain, body) };
}

function parseJsonOrNull(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** For a DELETE that may carry a body: no body at all is the same as `{}`. */
export async function readOptionalJson<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.infer<T>> {
  const text = (await request.text()).trim();
  return parseBody(schema, text === "" ? {} : parseJsonOrNull(text));
}

export function readCookie(request: Request, name: string): string | undefined {
  const pairs = request.headers.get("cookie")?.split(";") ?? [];
  const match = pairs.map((p) => p.trim()).find((p) => p.startsWith(`${name}=`));
  return match?.slice(name.length + 1);
}

/** What `clientIp` returns when no trusted header is configured: it names no real address. */
export const UNKNOWN_IP = "unknown";

/**
 * A client can send any header, so none is trusted unless a proxy is configured to set it. A proxy
 * appends, hence the last value. Without one the result is `UNKNOWN_IP`, shared by every visitor,
 * so a limit keyed on it would punish everyone for one person's tries.
 */
export function clientIp(request: { headers: Headers }, header = env().CLIENT_IP_HEADER): string {
  const value = header ? request.headers.get(header) : null;
  return value?.split(",").at(-1)?.trim() || UNKNOWN_IP;
}
