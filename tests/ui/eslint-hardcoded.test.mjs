import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { repoRoot, templateRoot } from "../helpers/core-test.mjs";

const configPath = join(templateRoot, "packages/config/eslint.config.js");

test("lint fails on hardcoded hex color outside tokens", () => {
  const dir = join(repoRoot, "eslint-fixtures/apps/web/src");
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "hardcoded-color.tsx");
  writeFileSync(
    file,
    `export const badColor = "#ff0000";\nexport const badSize = "w-[12px]";\n`,
    "utf8",
  );
  try {
    const result = spawnSync(
      process.execPath,
      [join(repoRoot, "node_modules/eslint/bin/eslint.js"), "-c", configPath, file],
      { cwd: repoRoot, encoding: "utf8" },
    );
    assert.notEqual(result.status, 0, result.stdout + result.stderr);
    assert.match(`${result.stdout}\n${result.stderr}`, /design tokens|KIT-0021/);
  } finally {
    rmSync(join(repoRoot, "eslint-fixtures/apps"), {
      recursive: true,
      force: true,
    });
  }
});
