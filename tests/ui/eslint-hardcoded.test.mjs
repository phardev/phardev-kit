import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { repoRoot, templateRoot } from "../helpers/core-test.mjs";

const configPath = join(templateRoot, "packages/config/eslint.config.js");
const eslintBin = join(repoRoot, "node_modules/eslint/bin/eslint.js");

test("lint fails on hardcoded hex color outside token pipeline exceptions", () => {
  const file = join(
    repoRoot,
    "eslint-fixtures/packages/ui/src/components/hardcoded-color.tsx",
  );
  const result = spawnSync(
    process.execPath,
    [eslintBin, "-c", configPath, file],
    { cwd: repoRoot, encoding: "utf8" },
  );
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(`${result.stdout}\n${result.stderr}`, /design tokens|KIT-0021/);
});
