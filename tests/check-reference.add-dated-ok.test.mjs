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

test("ajout d'un dossier daté docs/reference/<source>-<AAAA-MM-JJ>/ → OK", () => {
  const dir = createProjectFixture();
  try {
    writeFileSync(
      join(dir, "docs", "reference", "README.md"),
      "# ref\n",
      "utf8",
    );
    const base = initGitBase(dir);

    const dated = join(dir, "docs", "reference", "proto-2026-11-11");
    mkdirSync(dated, { recursive: true });
    writeFileSync(join(dated, "screen.md"), "capture\n", "utf8");

    const check = runKitScript(dir, "check-reference.mjs", [`--base=${base}`]);
    assert.equal(check.status, 0);
    assert.match(check.stdout, /check-reference OK/);
  } finally {
    destroyProjectFixture(dir);
  }
});
