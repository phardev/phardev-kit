import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  runCheckKitLock,
} from "./helpers/kit-lock-fixture.mjs";

test("fichier ajouté sous .kit/ absent du lock → échec", () => {
  const dir = createProjectFixture();
  try {
    mkdirSync(join(dir, ".kit", "rules"), { recursive: true });
    writeFileSync(join(dir, ".kit", "rules", "extra.md"), "# extra\n", "utf8");
    const result = runCheckKitLock(dir);
    assert.notEqual(result.status, 0);
    const output = `${result.stdout}${result.stderr}`;
    assert.match(output, /\.kit\/rules\/extra\.md/);
    assert.match(output, /absent du kit\.lock/);
    assert.match(output, /fais une kit-proposal/);
  } finally {
    destroyProjectFixture(dir);
  }
});
