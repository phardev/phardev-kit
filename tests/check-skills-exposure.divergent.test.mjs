import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  runKitScript,
} from "./helpers/kit-lock-fixture.mjs";

test("copie dans .cursor/skills/ différente de sa source → échec", () => {
  const dir = createProjectFixture();
  try {
    const src = join(dir, ".kit", "skills", "pocock", "demo-skill");
    mkdirSync(src, { recursive: true });
    writeFileSync(join(src, "SKILL.md"), "# demo\n", "utf8");

    const expose = runKitScript(dir, "expose-skills.mjs");
    assert.equal(expose.status, 0);

    writeFileSync(
      join(dir, ".cursor", "skills", "demo-skill", "SKILL.md"),
      "# tampered\n",
      "utf8",
    );

    const check = runKitScript(dir, "check-skills-exposure.mjs");
    assert.notEqual(check.status, 0);
    assert.match(`${check.stdout}${check.stderr}`, /contenu différent|différent/);
  } finally {
    destroyProjectFixture(dir);
  }
});
