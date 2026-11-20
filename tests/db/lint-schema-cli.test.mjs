import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const cli = join(root, "template/packages/db/scripts/lint-schema.mjs");

test("lint-schema CLI registers kit tables (not 0) and exits 0 with kit debt warn", () => {
  const result = spawnSync(
    process.execPath,
    ["--experimental-strip-types", cli],
    {
      cwd: join(root, "template/packages/db"),
      encoding: "utf8",
      env: process.env,
    },
  );
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /schema lint ok \([1-9]\d* table/);
  assert.match(result.stderr + result.stdout, /kit debt|#008|actor_user_id/);
});
