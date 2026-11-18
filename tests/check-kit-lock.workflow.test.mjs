import assert from "node:assert/strict";
import { appendFileSync, cpSync, existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  runCheckKitLock,
  templateRoot,
} from "./helpers/kit-lock-fixture.mjs";

test("modifier ci.yml dans un projet généré → fais une kit-proposal", () => {
  const dir = createProjectFixture();
  try {
    // renovate.json est aussi verrouillé
    if (existsSync(join(templateRoot, "renovate.json"))) {
      cpSync(join(templateRoot, "renovate.json"), join(dir, "renovate.json"));
    }
    const ci = join(dir, ".github", "workflows", "ci.yml");
    assert.ok(existsSync(ci));
    appendFileSync(ci, "\n# tamper\n", "utf8");
    const result = runCheckKitLock(dir);
    assert.notEqual(result.status, 0);
    const output = `${result.stdout}${result.stderr}`;
    assert.match(output, /\.github\/workflows\/ci\.yml/);
    assert.match(output, /fais une kit-proposal/);
  } finally {
    destroyProjectFixture(dir);
  }
});
