import assert from "node:assert/strict";
import { appendFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  runCheckKitLock,
} from "./helpers/kit-lock-fixture.mjs";

test("fichier verrouillé modifié → échec + « fais une kit-proposal »", () => {
  const dir = createProjectFixture();
  try {
    appendFileSync(join(dir, ".kit", "rules", "AGENTS-core.md"), "\n# tamper\n");
    const result = runCheckKitLock(dir);
    assert.notEqual(result.status, 0);
    const output = `${result.stdout}${result.stderr}`;
    assert.match(output, /fais une kit-proposal/);
    assert.match(output, /empreinte divergente/);
  } finally {
    destroyProjectFixture(dir);
  }
});
