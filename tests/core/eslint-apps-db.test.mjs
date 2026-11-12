import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { repoRoot, templateRoot } from "../helpers/core-test.mjs";

const configPath = join(templateRoot, "packages/config/eslint.config.js");

test("lint fails when an apps/* file imports @repo/db", () => {
  const dir = join(repoRoot, "eslint-fixtures/apps/web/src");
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "import-db.ts");
  writeFileSync(
    file,
    `import { createDb } from "@repo/db";\nexport const x = createDb;\n`,
    "utf8",
  );

  try {
    const result = spawnSync(
      process.execPath,
      [join(repoRoot, "node_modules/eslint/bin/eslint.js"), "-c", configPath, file],
      { cwd: repoRoot, encoding: "utf8" },
    );
    assert.notEqual(result.status, 0, result.stdout + result.stderr);
    const out = `${result.stdout}\n${result.stderr}`;
    assert.match(out, /@repo\/db|KIT-0003/);
  } finally {
    rmSync(join(repoRoot, "eslint-fixtures/apps"), { recursive: true, force: true });
  }
});
