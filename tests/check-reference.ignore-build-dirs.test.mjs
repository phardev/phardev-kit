/**
 * #93 — build dirs ignored; real source offenders still fail.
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

test("check-reference: ignore .next, but flag docs/reference in sources", () => {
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

    const okBuildOnly = runKitScript(dir, "check-reference.mjs", [
      `--base=${base}`,
    ]);
    assert.equal(
      okBuildOnly.status,
      0,
      `build dir alone must pass: ${okBuildOnly.stdout}${okBuildOnly.stderr}`,
    );
    assert.match(okBuildOnly.stdout, /check-reference OK/);

    mkdirSync(join(dir, "apps", "web", "src"), { recursive: true });
    writeFileSync(
      join(dir, "apps", "web", "src", "bad.ts"),
      'import x from "../../docs/reference/proto-2026-01-01/ui";\n',
      "utf8",
    );

    const failSource = runKitScript(dir, "check-reference.mjs", [
      `--base=${base}`,
    ]);
    assert.notEqual(failSource.status, 0);
    assert.match(
      `${failSource.stdout}${failSource.stderr}`,
      /apps\/web\/src\/bad\.ts/,
    );
    assert.match(
      `${failSource.stdout}${failSource.stderr}`,
      /docs\/reference/,
    );
  } finally {
    destroyProjectFixture(dir);
  }
});
