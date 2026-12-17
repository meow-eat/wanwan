import type { NextConfig } from "next";

// Phones on the LAN hit the dev server by IP; Next blocks dev assets for unknown origins.
const devOrigin = process.env.APP_URL ? new URL(process.env.APP_URL).hostname : undefined;

const nextConfig: NextConfig = {
  // Stops `next dev` from writing AGENTS.md into the repo.
  agentRules: false,
  experimental: { agentUpgrade: false },
  output: "standalone",
  serverExternalPackages: ["argon2", "pino"],
  allowedDevOrigins: devOrigin ? [devOrigin] : [],
};

export default nextConfig;
