/**
 * #83 — kit ci:local never runs Playwright; selection plan still lists browser when enabled.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  KIT_TEST_SCRIPTS_NEEDING_DB,
  kitCiLocalTestScriptsForPaths,
  kitTestScriptsForPaths,
} from "../../scripts/ci-local-zones.mjs";
import { resolveTestPatterns } from "../../scripts/kit-test-files.mjs";

const repoRoot = join(fileURLToPath(new URL("../..", import.meta.url)));
const uiUnitDir = join(repoRoot, "tests/ui");
const uiBrowserDir = join(repoRoot, "tests/ui/browser");
const uiPaths = ["template/packages/ui/src/button.tsx"];

test("e2e.enabled=false + UI → plan and ci:local = test:ui only", () => {
  const plan = kitTestScriptsForPaths(uiPaths, { e2eEnabled: false });
  const run = kitCiLocalTestScriptsForPaths(uiPaths, { e2eEnabled: false });
  assert.deepEqual(plan, ["test:ui"]);
  assert.deepEqual(run, ["test:ui"]);
  assert.equal(KIT_TEST_SCRIPTS_NEEDING_DB.includes("test:ui"), false);
});

test("e2e.enabled=true + UI → plan lists test:ui:browser (selection only, no launch)", () => {
  const plan = kitTestScriptsForPaths(uiPaths, { e2eEnabled: true });
  assert.deepEqual(plan, ["test:ui", "test:ui:browser"]);
  assert.ok(
    plan.includes("test:ui:browser"),
    "true mode must still schedule browser in the plan",
  );
});

test("kit ci:local never executes test:ui:browser even when e2e.enabled=true", () => {
  const run = kitCiLocalTestScriptsForPaths(uiPaths, { e2eEnabled: true });
  assert.deepEqual(run, ["test:ui"]);
  assert.equal(run.includes("test:ui:browser"), false);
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
