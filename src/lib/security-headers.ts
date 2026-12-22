import { turnstileScriptUrl } from "@/features/auth/turnstile-urls";

const turnstileOrigin = new URL(turnstileScriptUrl).origin;

/**
 * Scripts need this request's nonce; what those scripts load is trusted with them. Styles allow
 * inline because React `style` attributes (drag and drop, colour chips) cannot carry a nonce.
 */
export function contentSecurityPolicy(nonce: string, { dev = false } = {}): string {
  const directives = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      ...(dev ? ["'unsafe-eval'"] : []),
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "blob:", "data:"],
    "font-src": ["'self'"],
    "connect-src": ["'self'"],
    "frame-src": [turnstileOrigin],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}
