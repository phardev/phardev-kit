import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { repoRoot, templateRoot } from "../helpers/core-test.mjs";

const configPath = join(templateRoot, "packages/config/eslint.config.js");
const eslintBin = join(repoRoot, "node_modules/eslint/bin/eslint.js");

/** @param {string} relativeFixture */
function lintFixture(relativeFixture) {
  const file = join(repoRoot, relativeFixture);
  return spawnSync(process.execPath, [eslintBin, "-c", configPath, file], {
    cwd: repoRoot,
    encoding: "utf8",
  });
}

test("lint fails on hardcoded hex color outside token pipeline exceptions", () => {
  const result = lintFixture(
    "eslint-fixtures/packages/ui/src/components/hardcoded-color.tsx",
  );
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(`${result.stdout}\n${result.stderr}`, /design tokens|KIT-0021/);
});

test("lint fails on hardcoded scale-[0.97] in packages/ui components", () => {
  const result = lintFixture(
    "eslint-fixtures/packages/ui/src/components/hardcoded-scale.tsx",
  );
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(`${result.stdout}\n${result.stderr}`, /design tokens|KIT-0021|scale/);
});

test("lint fails on hardcoded oklch(...) in packages/ui components", () => {
  const result = lintFixture(
    "eslint-fixtures/packages/ui/src/components/hardcoded-oklch.tsx",
  );
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(`${result.stdout}\n${result.stderr}`, /design tokens|KIT-0021|oklch/);
});
