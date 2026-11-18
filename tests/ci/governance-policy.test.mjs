import assert from "node:assert/strict";
import { test } from "node:test";
import { computeRisk } from "../../template/.kit/scripts/ci/risk.mjs";
import {
  automergeDecisionAfterRecalc,
  shouldArmAutomerge,
  shouldClearRevueOkOnSynchronize,
  shouldDisableAutomergeOnSynchronize,
  isRevueOkRequired,
  missingBaselinesCountAsCapturesDiff,
} from "../../template/.kit/scripts/ci/governance-policy.mjs";

test("retirer revue-ok sur synchronize uniquement", () => {
  assert.equal(shouldClearRevueOkOnSynchronize("synchronize"), true);
  assert.equal(shouldClearRevueOkOnSynchronize("opened"), false);
  assert.equal(shouldClearRevueOkOnSynchronize("labeled"), false);
  assert.equal(shouldDisableAutomergeOnSynchronize("synchronize"), true);
});

test("🟢 puis push qui passe en 🔴 → automerge désarmé", () => {
  const previous = computeRisk({
    files: [{ path: "apps/web/src/components/Button.tsx" }],
  });
  assert.equal(previous.level, "green");
  assert.equal(previous.allowAutomerge, true);
  assert.equal(shouldArmAutomerge(previous), true);

  const next = computeRisk({
    files: [{ path: "packages/db/migrations/0001.sql", patch: "+ --\n" }],
  });
  assert.equal(next.level, "red");
  assert.equal(next.allowAutomerge, false);

  const decision = automergeDecisionAfterRecalc(previous, next);
  assert.equal(decision.disableAuto, true);
  assert.equal(decision.armAuto, false);
});

test("reste 🟢 éligible → ré-armer", () => {
  const green = computeRisk({
    files: [{ path: "apps/web/src/components/Button.tsx" }],
  });
  const decision = automergeDecisionAfterRecalc(green, green);
  assert.equal(decision.armAuto, true);
});

test("captures-diff → revue-ok requis même en 🟢", () => {
  const risk = computeRisk({
    files: [{ path: "apps/web/src/components/Button.tsx" }],
    capturesDiff: true,
  });
  assert.equal(risk.level, "green");
  assert.equal(isRevueOkRequired(risk, true), true);
  assert.equal(risk.requireRevueOk, true);
});

test("écran @visual sans baseline PNG → captures-diff", () => {
  assert.equal(missingBaselinesCountAsCapturesDiff(false), true);
  assert.equal(missingBaselinesCountAsCapturesDiff(true), false);
});
