import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");
const adminPath = join(
  repoRoot,
  "template/.kit/scripts/db-test/admin.mjs",
);

test("admin.mjs injects composeDbTestEnv for docker compose calls", () => {
  const src = readFileSync(adminPath, "utf8");
  assert.match(src, /composeDbTestEnv/);
  assert.match(src, /env:\s*composeDbTestEnv\(\)/);
  assert.doesNotMatch(src, /env:\s*process\.env/);
});
