import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  runCheckKitLock,
  writeKitLock,
} from "./helpers/kit-lock-fixture.mjs";

test("kit.lock au mauvais format → échec avec message explicite", () => {
  const dir = createProjectFixture();
  try {
    writeKitLock(dir, { version: "0.1.0" });
    const result = runCheckKitLock(dir);
    assert.notEqual(result.status, 0);
    const output = `${result.stdout}${result.stderr}`;
    assert.match(output, /mauvais format/);
    assert.match(output, /"files"/);
  } finally {
    destroyProjectFixture(dir);
  }
});
