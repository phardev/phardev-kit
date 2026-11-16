import { defineConfig } from "vitest/config";

/**
 * Integration tests — one TEMPLATE DB clone per file (KIT-0015).
 * Requires `pnpm db:test:up` first; CI stops the container after.
 */
export default defineConfig({
  test: {
    name: "integration",
    include: ["packages/*/src/**/*.integration.test.ts"],
    exclude: ["**/node_modules/**", "apps/web/**"],
    environment: "node",
    pool: "forks",
    globalSetup: ["./.kit/scripts/db-test/vitest-integration-global-setup.mjs"],
    setupFiles: ["./.kit/scripts/db-test/vitest-integration-setup.mjs"],
    // Isolation is per-file DB clone — parallel by file (unique clone names).
    fileParallelism: true,
    maxWorkers: Math.max(
      1,
      Math.min(4, Number(process.env.PHARDEV_TEST_CONCURRENCY) || 4),
    ),
  },
});
