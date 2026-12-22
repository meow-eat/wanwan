import type { NextConfig } from "next";

// Phones on the LAN hit the dev server by IP; Next blocks dev assets for unknown origins.
const devOrigin = process.env.APP_URL ? new URL(process.env.APP_URL).hostname : undefined;

// The same for every response. The content security policy needs a nonce, so `src/proxy.ts` sets it.
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin" },
];

const nextConfig: NextConfig = {
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  // Stops `next dev` from writing AGENTS.md into the repo.
  agentRules: false,
  experimental: { agentUpgrade: false },
  output: "standalone",
  serverExternalPackages: ["argon2", "pino"],
  allowedDevOrigins: devOrigin ? [devOrigin] : [],
};

export default nextConfig;
