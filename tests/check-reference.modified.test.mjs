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

test("modification d'un fichier existant de docs/reference/ → échec", () => {
  const dir = createProjectFixture();
  try {
    const dated = join(dir, "docs", "reference", "demo-2026-01-01");
    mkdirSync(dated, { recursive: true });
    writeFileSync(join(dated, "note.md"), "original\n", "utf8");
    const base = initGitBase(dir);

    writeFileSync(join(dated, "note.md"), "changed\n", "utf8");
    const check = runKitScript(dir, "check-reference.mjs", [`--base=${base}`]);
    assert.notEqual(check.status, 0);
    assert.match(`${check.stdout}${check.stderr}`, /modifié/);
  } finally {
    destroyProjectFixture(dir);
  }
});
