import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  runKitScript,
} from "./helpers/kit-lock-fixture.mjs";

test("titres issue et labels formulaire désalignés → échec", () => {
  const dir = createProjectFixture();
  try {
    const formPath = join(dir, ".github", "ISSUE_TEMPLATE", "task.yml");
    const raw = readFileSync(formPath, "utf8");
    writeFileSync(
      formPath,
      raw.replace("label: Contexte", "label: Contexte modifié"),
      "utf8",
    );
    const check = runKitScript(dir, "check-issue-sections.mjs");
    assert.notEqual(check.status, 0);
    assert.match(`${check.stdout}${check.stderr}`, /écart|différente/);
  } finally {
    destroyProjectFixture(dir);
  }
});
