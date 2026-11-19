import type { NextConfig } from "next";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  requiredSecurityHeaderNames,
  STATIC_SECURITY_HEADERS,
} from "./src/security/headers.ts";

// Keep the required-names helper reachable for knip + kit HTTP tests (F-06).
if (requiredSecurityHeaderNames().length < 5) {
  throw new Error("requiredSecurityHeaderNames incomplete");
}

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
