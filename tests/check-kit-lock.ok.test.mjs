import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  runCheckKitLock,
} from "./helpers/kit-lock-fixture.mjs";

test("tout conforme → succès", () => {
  const dir = createProjectFixture();
  try {
    const result = runCheckKitLock(dir);
    assert.equal(result.status, 0);
    assert.match(result.stdout, /kit\.lock OK/);
  } finally {
    destroyProjectFixture(dir);
  }
});
