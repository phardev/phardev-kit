import assert from "node:assert/strict";
import { test } from "node:test";
import { computeRisk, CAPTURES_DIFF_LABEL } from "../../template/.kit/scripts/ci/risk.mjs";

test("capturesDiff (label ou check visual) → revue-ok, pas d'automerge", () => {
  const viaFlag = computeRisk({
    files: [{ path: "apps/web/src/components/Button.tsx" }],
    capturesDiff: true,
  });
  assert.equal(viaFlag.requireRevueOk, true);
  assert.equal(viaFlag.allowAutomerge, false);
  assert.ok(viaFlag.reasons.some((r) => r.includes("captures")));
  assert.equal(CAPTURES_DIFF_LABEL, "captures-diff");
});
