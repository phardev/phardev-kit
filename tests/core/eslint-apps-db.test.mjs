import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { repoRoot, templateRoot } from "../helpers/core-test.mjs";

const configPath = join(templateRoot, "packages/config/eslint.config.js");
const eslintBin = join(repoRoot, "node_modules/eslint/bin/eslint.js");

test("lint fails when an apps/* file imports @repo/db", () => {
  const file = join(repoRoot, "eslint-fixtures/apps/web/src/import-db.ts");
  const result = spawnSync(
    process.execPath,
    [eslintBin, "-c", configPath, file],
    { cwd: repoRoot, encoding: "utf8" },
  );
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  const out = `${result.stdout}\n${result.stderr}`;
  assert.match(out, /@repo\/db|KIT-0003/);
});
