import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  runCheckKitLock,
  writeKitLock,
} from "./helpers/kit-lock-fixture.mjs";

test("kit.lock illisible (JSON invalide) → échec avec message explicite", () => {
  const dir = createProjectFixture();
  try {
    writeKitLock(dir, "{not-json");
    const result = runCheckKitLock(dir);
    assert.notEqual(result.status, 0);
    const output = `${result.stdout}${result.stderr}`;
    assert.match(output, /illisible/);
    assert.match(output, /JSON invalide/);
  } finally {
    destroyProjectFixture(dir);
  }
});
