import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  runKitScript,
} from "./helpers/kit-lock-fixture.mjs";

test("skill local avec le même nom qu'un skill du kit → échec explicite", () => {
  const dir = createProjectFixture();
  try {
    const kitSkill = join(dir, ".kit", "skills", "pocock", "shared-name");
    mkdirSync(kitSkill, { recursive: true });
    writeFileSync(join(kitSkill, "SKILL.md"), "# kit\n", "utf8");

    const localSkill = join(dir, "skills", "local", "shared-name");
    mkdirSync(localSkill, { recursive: true });
    writeFileSync(join(localSkill, "SKILL.md"), "# local\n", "utf8");

    const expose = runKitScript(dir, "expose-skills.mjs");
    assert.notEqual(expose.status, 0);
    assert.match(
      `${expose.stdout}${expose.stderr}`,
      /conflit|entre en conflit/,
    );
  } finally {
    destroyProjectFixture(dir);
  }
});
