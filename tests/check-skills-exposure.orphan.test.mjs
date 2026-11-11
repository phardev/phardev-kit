import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  runKitScript,
} from "./helpers/kit-lock-fixture.mjs";

test("skill dans .cursor/skills/ sans source → échec", () => {
  const dir = createProjectFixture();
  try {
    runKitScript(dir, "expose-skills.mjs");
    const orphan = join(dir, ".cursor", "skills", "orphan-skill");
    mkdirSync(orphan, { recursive: true });
    writeFileSync(join(orphan, "SKILL.md"), "# orphan\n", "utf8");

    const check = runKitScript(dir, "check-skills-exposure.mjs");
    assert.notEqual(check.status, 0);
    assert.match(
      `${check.stdout}${check.stderr}`,
      /aucune source|orphan-skill/,
    );
  } finally {
    destroyProjectFixture(dir);
  }
});
