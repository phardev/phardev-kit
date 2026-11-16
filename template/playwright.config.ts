import { defineConfig, devices } from "@playwright/test";
import { E2E_ORIGIN, E2E_PORT, e2eWebServerEnv } from "./e2e/helpers/env.ts";

const env = e2eWebServerEnv();
const shard = process.env.PW_SHARD;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? "github" : "list",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  ...(shard
    ? {
        shard: {
          current: Number(shard.split("/")[0]),
          total: Number(shard.split("/")[1]),
        },
      }
    : {}),
  use: {
    baseURL: E2E_ORIGIN,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: `pnpm --filter @repo/web exec next build && pnpm --filter @repo/web exec next start -H 127.0.0.1 -p ${E2E_PORT}`,
    url: `${E2E_ORIGIN}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env,
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "chromium-smoke",
      dependencies: ["setup"],
      testMatch: /.*\.smoke\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
