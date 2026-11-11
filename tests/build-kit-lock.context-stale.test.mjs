import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { repoRoot, templateRoot } from "./helpers/kit-lock-fixture.mjs";

test("GLOSSARY-kit.md périmé → build-kit-lock --check échoue", () => {
  const dst = join(templateRoot, ".kit", "GLOSSARY-kit.md");
  const original = readFileSync(dst);
  try {
    appendFileSync(dst, "\n<!-- stale -->\n");
    const result = spawnSync(
      process.execPath,
      ["scripts/build-kit-lock.mjs", "--check"],
      { cwd: repoRoot, encoding: "utf8" },
    );
    assert.notEqual(result.status, 0);
    assert.match(
      `${result.stdout}${result.stderr}`,
      /GLOSSARY-kit|périmé/,
    );
  } finally {
    writeFileSync(dst, original);
  }
});
