/**
 * #93 — chunks under .next must not trip check-reference.
 */
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  initGitBase,
  runKitScript,
} from "./helpers/kit-lock-fixture.mjs";

test("docs/reference dans apps/web/.next/ → ignoré (OK)", () => {
  const dir = createProjectFixture();
  try {
    writeFileSync(
      join(dir, "docs", "reference", "README.md"),
      "# ref\n",
      "utf8",
    );
    const base = initGitBase(dir);

    mkdirSync(join(dir, "apps", "web", ".next", "static"), { recursive: true });
    writeFileSync(
      join(dir, "apps", "web", ".next", "static", "chunk.js"),
      'const x = "docs/reference/proto";\n',
      "utf8",
    );

    const check = runKitScript(dir, "check-reference.mjs", [`--base=${base}`]);
    assert.equal(check.status, 0, `${check.stdout}${check.stderr}`);
    assert.match(check.stdout, /check-reference OK/);
  } finally {
    destroyProjectFixture(dir);
  }
});
