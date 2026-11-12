import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ONE_BUTTON_STATES,
  ONE_BUTTON_STATUS,
} from "../../template/packages/ui/src/patterns/one-button-states.ts";

test("one-button declares exactly the four required states", () => {
  assert.deepEqual([...ONE_BUTTON_STATES], [
    "loading",
    "empty",
    "error",
    "success",
  ]);
  for (const state of ONE_BUTTON_STATES) {
    assert.equal(typeof ONE_BUTTON_STATUS[state], "string");
    assert.ok(ONE_BUTTON_STATUS[state].length > 0);
  }
});
