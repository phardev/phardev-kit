import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createProjectFixture,
  destroyProjectFixture,
  runKitScript,
} from "./helpers/kit-lock-fixture.mjs";

test("titres issue-body-sections et labels task.yml identiques → OK", () => {
  const dir = createProjectFixture();
  try {
    const check = runKitScript(dir, "check-issue-sections.mjs");
    assert.equal(check.status, 0);
    assert.match(check.stdout, /check-issue-sections OK/);
  } finally {
    destroyProjectFixture(dir);
  }
});
