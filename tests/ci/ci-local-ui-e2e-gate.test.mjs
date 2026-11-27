/**
 * #83 — e2e.enabled=false → touching UI must not schedule Playwright in ci:local.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  KIT_TEST_SCRIPTS_NEEDING_DB,
  kitTestScriptsForPaths,
} from "../../scripts/ci-local-zones.mjs";
import { resolveTestPatterns } from "../../scripts/kit-test-files.mjs";

const repoRoot = join(fileURLToPath(new URL("../..", import.meta.url)));
const uiUnitDir = join(repoRoot, "tests/ui");
const uiBrowserDir = join(repoRoot, "tests/ui/browser");

test("e2e.enabled=false + template/packages/ui → test:ui only (no Playwright)", () => {
  const scripts = kitTestScriptsForPaths(
    ["template/packages/ui/src/button.tsx"],
    { e2eEnabled: false },
  );
  assert.deepEqual(scripts, ["test:ui"]);
  assert.equal(scripts.includes("test:ui:browser"), false);
  assert.equal(
    KIT_TEST_SCRIPTS_NEEDING_DB.includes("test:ui"),
    false,
    "unit UI must not pull disposable DB / browser stack",
  );
});

test("e2e.enabled=true + template/packages/ui → unit + browser (rc.7)", () => {
  const scripts = kitTestScriptsForPaths(
    ["template/packages/ui/src/button.tsx"],
    { e2eEnabled: true },
  );
  assert.deepEqual(scripts, ["test:ui", "test:ui:browser"]);
});

test("tests/ui unit files do not import playwright; browser/ does", () => {
  const unitFiles = readdirSync(uiUnitDir)
    .filter((f) => f.endsWith(".test.mjs"))
    .map((f) => join(uiUnitDir, f));
  assert.ok(unitFiles.length >= 1, "expected unit UI tests");
  for (const file of unitFiles) {
    const src = readFileSync(file, "utf8");
    assert.doesNotMatch(
      src,
      /playwright|chromium\.launch/,
      `${file} must stay browser-free`,
    );
  }

  const browserFiles = readdirSync(uiBrowserDir)
    .filter((f) => f.endsWith(".test.mjs"))
    .map((f) => join(uiBrowserDir, f));
  assert.ok(browserFiles.length >= 1, "expected browser UI tests");
  for (const file of browserFiles) {
    const src = readFileSync(file, "utf8");
    assert.match(src, /playwright/, `${file} should use Playwright`);
  }
});

test("resolveTestPatterns keeps test:ui and test:ui:browser globs disjoint", () => {
  const unit = resolveTestPatterns(repoRoot, ["tests/ui/*.test.mjs"]);
  const browser = resolveTestPatterns(repoRoot, [
    "tests/ui/browser/**/*.test.mjs",
  ]);
  assert.ok(unit.every((f) => !f.includes("/browser/")));
  assert.ok(browser.every((f) => f.startsWith("tests/ui/browser/")));
  assert.ok(unit.length >= 1);
  assert.ok(browser.length >= 1);
});
