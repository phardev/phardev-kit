import assert from "node:assert/strict";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  runKitScript,
} from "./helpers/kit-lock-fixture.mjs";

test("skill local valide → exposé et OK", () => {
  const dir = createProjectFixture();
  try {
    const localSkill = join(dir, "skills", "local", "my-local");
    mkdirSync(localSkill, { recursive: true });
    writeFileSync(join(localSkill, "SKILL.md"), "# my-local\n", "utf8");

    const expose = runKitScript(dir, "expose-skills.mjs");
    assert.equal(expose.status, 0);
    assert.equal(
      existsSync(join(dir, ".cursor", "skills", "my-local", "SKILL.md")),
      true,
    );
    assert.equal(
      existsSync(join(dir, ".claude", "skills", "my-local", "SKILL.md")),
      true,
    );

    const check = runKitScript(dir, "check-skills-exposure.mjs");
    assert.equal(check.status, 0);
    assert.match(check.stdout, /skills exposure OK/);
  } finally {
    destroyProjectFixture(dir);
  }
});
