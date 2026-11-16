import { defineConfig } from "vitest/config";

/** Unit tests — no Postgres (KIT-0015). */
export default defineConfig({
  test: {
    name: "unit",
    include: [
      "packages/*/src/**/*.test.ts",
      "packages/*/src/**/*.unit.test.ts",
    ],
    exclude: [
      "**/*.integration.test.ts",
      "**/node_modules/**",
      "apps/web/**",
    ],
    environment: "node",
    pool: "forks",
  },
});
