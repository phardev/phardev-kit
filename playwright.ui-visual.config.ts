/**
 * Visual baselines for /ui-lab (Lot 9 UI — étape 4). See docs/design/visual-baselines.md.
 *
 * - Compare (PR CI):  pnpm test:ui:visual
 * - Update (manual):  GitHub Actions « UI visual baselines » (workflow_dispatch) on the
 *   official Playwright Linux image — never auto on pull_request.
 *
 * `updateSnapshots` is deliberately NOT set here. Local `--update-snapshots` is debug-only;
 * committed PNGs must come from Linux CI (ADR-0021).
 */
import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.UI_VISUAL_PORT ?? 4173);
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "tests/ui-visual",
  // Committed baselines. No {platform} segment: one set of PNGs shared by every OS.
  snapshotPathTemplate:
    "{testDir}/__screenshots__/{testFileName}/{arg}{ext}",
  outputDir: "tests/ui-visual/.test-results",
  fullyParallel: true,
  // Never let a stray test.only reach CI.
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  // One worker: three viewport tests share one next-dev (avoid parallel page storms).
  workers: 1,
  // Hard cap — a hung next-dev must not burn the runner for hours.
  globalTimeout: 20 * 60 * 1000,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "tests/ui-visual/.report" }],
  ],
  timeout: 60_000,
  expect: {
    toHaveScreenshot: {
      // Max 2% of pixels may differ (anti-aliasing across machines); beyond that → failure.
      maxDiffPixelRatio: 0.02,
      // Per-pixel YIQ tolerance (Playwright default 0.2 is lenient; keep it tight).
      threshold: 0.15,
      animations: "disabled",
      caret: "hide",
      scale: "css",
    },
  },
  use: {
    ...devices["Desktop Chrome"],
    baseURL: BASE_URL,
    reducedMotion: "reduce",
    colorScheme: "light",
    locale: "fr-FR",
    timezoneId: "UTC",
    deviceScaleFactor: 1,
  },
  projects: [{ name: "ui-lab" }],
  webServer: {
    // --import aliases: auth helpers import @repo/* before template/node_modules exists.
    command:
      "node --import ./scripts/register-repo-aliases.mjs scripts/ui-visual-webserver.mjs",
    url: `${BASE_URL}/ui-lab`,
    // Fresh server each run so the DB / env are the disposable ones.
    reuseExistingServer: false,
    timeout: 240_000,
    gracefulShutdown: { signal: "SIGTERM", timeout: 15_000 },
    stdout: "pipe",
    stderr: "pipe",
  },
});
