import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  initGitBase,
  runKitScript,
} from "./helpers/kit-lock-fixture.mjs";

test("ajout hors dossier daté (docs/reference/truc.html) → échec", () => {
  const dir = createProjectFixture();
  try {
    writeFileSync(
      join(dir, "docs", "reference", "README.md"),
      "# ref\n",
      "utf8",
    );
    const base = initGitBase(dir);

    writeFileSync(
      join(dir, "docs", "reference", "truc.html"),
      "<html></html>\n",
      "utf8",
    );

    const check = runKitScript(dir, "check-reference.mjs", [`--base=${base}`]);
    assert.notEqual(check.status, 0);
    assert.match(`${check.stdout}${check.stderr}`, /hors dossier daté/);
  } finally {
    destroyProjectFixture(dir);
  }
});
