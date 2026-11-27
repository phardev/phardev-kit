/**
 * Lance Playwright si `kitConfig.e2e.enabled` (défaut true).
 * Sinon : message explicite + exit 0 (check CI requis reste vert).
 */
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isE2eEnabled } from "./resolve-enabled.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "../../..");

const enabled = await isE2eEnabled(projectRoot);
if (!enabled) {
  console.log(
    "e2e.enabled=false — Playwright skipped (explicit exit 0, ADR-0015 / #83)",
  );
  process.exit(0);
}

const extra = process.argv.slice(2);
const result = spawnSync(
  "pnpm",
  ["exec", "playwright", "test", ...extra],
  {
    cwd: projectRoot,
    stdio: "inherit",
    env: process.env,
  },
);

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
