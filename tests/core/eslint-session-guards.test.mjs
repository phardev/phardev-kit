import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { eslintFixtures, repoRoot, templateRoot } from "../helpers/core-test.mjs";

const configPath = join(templateRoot, "packages/config/eslint.config.js");

/**
 * @param {string} file
 */
function runEslint(file) {
  return spawnSync(
    process.execPath,
    [
      join(repoRoot, "node_modules/eslint/bin/eslint.js"),
      "-c",
      configPath,
      file,
    ],
    { cwd: repoRoot, encoding: "utf8" },
  );
}

test("lint fails on as VerifiedSession cast outside mint sites", () => {
  const file = join(eslintFixtures, "cast-verified-session.ts");
  const result = runEslint(file);
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  const out = `${result.stdout}\n${result.stderr}`;
  assert.match(out, /VerifiedSession/);
});

test("lint fails when a non-test module imports test-session", () => {
  const file = join(eslintFixtures, "import-test-session.ts");
  const result = runEslint(file);
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  const out = `${result.stdout}\n${result.stderr}`;
  assert.match(out, /test-session|createTestSession|test-only/i);
});
