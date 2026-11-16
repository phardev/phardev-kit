import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

test("Playwright pins port 3100 and never reuses an existing server", () => {
  const env = readFileSync(
    join(root, "template/e2e/helpers/env.ts"),
    "utf8",
  );
  const cfg = readFileSync(
    join(root, "template/playwright.config.ts"),
    "utf8",
  );

  assert.match(env, /export const E2E_PORT = 3100/);
  assert.match(env, /PLAYWRIGHT_REUSE_EXISTING_SERVER = false/);
  assert.match(cfg, /reuseExistingServer:\s*PLAYWRIGHT_REUSE_EXISTING_SERVER/);
  assert.doesNotMatch(cfg, /reuseExistingServer:\s*!process\.env\.CI/);
  assert.match(cfg, /E2E_PORT/);
});

test("e2e fixture password is generated at runtime (no repo literal)", () => {
  const seed = readFileSync(
    join(root, "template/e2e/helpers/seed-role.ts"),
    "utf8",
  );
  const env = readFileSync(
    join(root, "template/e2e/helpers/env.ts"),
    "utf8",
  );
  assert.doesNotMatch(seed, /E2eCorrectHorse/);
  assert.match(seed, /resolveE2eUserPassword/);
  assert.match(env, /resolveE2eUserPassword/);
  assert.match(env, /E2E_USER_PASSWORD/);
});
