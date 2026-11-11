import assert from "node:assert/strict";
import { unlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  runCheckKitLock,
} from "./helpers/kit-lock-fixture.mjs";

test("fichier verrouillé supprimé → échec", () => {
  const dir = createProjectFixture();
  try {
    unlinkSync(join(dir, ".github", "CODEOWNERS"));
    const result = runCheckKitLock(dir);
    assert.notEqual(result.status, 0);
    const output = `${result.stdout}${result.stderr}`;
    assert.match(output, /manquant/);
    assert.match(output, /fais une kit-proposal/);
  } finally {
    destroyProjectFixture(dir);
  }
});
