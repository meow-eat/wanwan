import type { z } from "zod";
import { env } from "./env";
import { AppError } from "./errors";
import { logger } from "./logger";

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

/**
 * Only the call sites. Database error messages carry query parameters (names, password hashes), so
 * the message is cut out first and nothing but `at ...` lines survive.
 */
function stackFrames(stack = "", message = ""): string[] {
  const afterMessage = message ? stack.slice(stack.indexOf(message) + message.length) : stack;
  return afterMessage
    .split("\n")
    .filter((line) => /^\s+at /.test(line))
    .slice(0, 5);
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

export async function readJson<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.infer<T>> {
  const body: unknown = await request.json().catch(() => null);
  const result = schema.safeParse(body);
  if (result.success) return result.data;

  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) {
    fields[String(issue.path[0] ?? "form")] ??= issue.message;
  }
  throw new AppError("VALIDATION", { fields });
}

export function readCookie(request: Request, name: string): string | undefined {
  const pairs = request.headers.get("cookie")?.split(";") ?? [];
  const match = pairs.map((p) => p.trim()).find((p) => p.startsWith(`${name}=`));
  return match?.slice(name.length + 1);
}

/**
 * A client can send any header, so none is trusted unless a proxy is configured to set it. A proxy
 * appends, hence the last value. Without one, everyone shares a single per-IP allowance.
 */
export function clientIp(request: Request, header = env().CLIENT_IP_HEADER): string {
  const value = header ? request.headers.get(header) : null;
  return value?.split(",").at(-1)?.trim() || "unknown";
}
