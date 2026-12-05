import { defineConfig } from "vitest/config";

/** Unit tests — no Postgres (KIT-0015). */
export default defineConfig({
  test: {
    name: "unit",
    include: [
      "packages/*/src/**/*.test.ts",
      "packages/*/src/**/*.unit.test.ts",
      // Apps: unit only when ci:local passes apps/<name>/src (#95)
      "apps/*/src/**/*.unit.test.ts",
    ],
    exclude: [
      "**/*.integration.test.ts",
      "**/node_modules/**",
    ],
    environment: "node",
    pool: "forks",
    // ci:local passes apps/<name>/src even with zero unit files (#122 / 036)
    passWithNoTests: true,
  },
});
