import type { NextConfig } from "next";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { STATIC_SECURITY_HEADERS } from "./src/security/headers.ts";

const appRoot = dirname(fileURLToPath(import.meta.url));
/**
 * Workspace root = parent of apps/ (template/ in the kit, project root after Copier).
 * Turbopack needs this so hoisted next under ../../node_modules/.pnpm stays in-root.
 */
const workspaceRoot = join(appRoot, "../..");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  transpilePackages: ["@repo/auth", "@repo/core", "@repo/db", "@repo/ui"],
  turbopack: { root: workspaceRoot },
  experimental: {
    /** Enables unauthorized() for protected pages (F-01). */
    authInterrupts: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [...STATIC_SECURITY_HEADERS],
      },
    ];
  },
};

export default nextConfig;
