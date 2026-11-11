import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  initGitBase,
  runKitScript,
} from "./helpers/kit-lock-fixture.mjs";

test("branche de base introuvable → échec (pas de succès silencieux)", () => {
  const dir = createProjectFixture();
  try {
    initGitBase(dir);
    const check = runKitScript(dir, "check-reference.mjs", [
      "--base=does-not-exist-ref",
    ]);
    assert.notEqual(check.status, 0);
    assert.match(`${check.stdout}${check.stderr}`, /introuvable/);
  } finally {
    destroyProjectFixture(dir);
  }
});
