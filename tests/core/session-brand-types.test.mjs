import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { repoRoot } from "../helpers/core-test.mjs";

test("unbranded { userId, orgId, role } is not assignable to VerifiedSession", () => {
  const tsc = join(repoRoot, "node_modules/typescript/bin/tsc");
  const project = join(repoRoot, "tests/fixtures/core/tsconfig.json");
  const result = spawnSync(process.execPath, [tsc, "-p", project, "--pretty", "false"], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  assert.equal(
    result.status,
    0,
    `expected clean tsc (@ts-expect-error must apply):\n${result.stdout}\n${result.stderr}`,
  );
});
