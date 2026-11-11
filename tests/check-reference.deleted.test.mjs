import assert from "node:assert/strict";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  initGitBase,
  runKitScript,
} from "./helpers/kit-lock-fixture.mjs";

test("suppression d'un fichier de docs/reference/ → échec", () => {
  const dir = createProjectFixture();
  try {
    const dated = join(dir, "docs", "reference", "demo-2026-01-01");
    mkdirSync(dated, { recursive: true });
    writeFileSync(join(dated, "note.md"), "original\n", "utf8");
    const base = initGitBase(dir);

    rmSync(join(dated, "note.md"));
    const check = runKitScript(dir, "check-reference.mjs", [`--base=${base}`]);
    assert.notEqual(check.status, 0);
    assert.match(`${check.stdout}${check.stderr}`, /supprimé/);
  } finally {
    destroyProjectFixture(dir);
  }
});
