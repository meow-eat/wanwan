import type { z } from "zod";
import { env } from "./env";
import { AppError } from "./errors";
import { logger } from "./logger";

type Handler = (request: Request) => Promise<Response>;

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
export function route(handler: Handler): Handler {
  return async (request) => {
    try {
      assertSameOrigin(request);
      return await handler(request);
    } catch (error) {
      if (error instanceof AppError) return errorResponse(error);
      // Only the error name and stack: messages from the database can contain user input.
      const { name, stack } = error instanceof Error ? error : new Error("Unknown");
      logger.error({
        name,
        stack: stack?.split("\n").slice(1, 6),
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

export function clientIp(request: Request): string {
  const value = request.headers.get(env().CLIENT_IP_HEADER);
  return value?.split(",")[0]?.trim() || "unknown";
}
