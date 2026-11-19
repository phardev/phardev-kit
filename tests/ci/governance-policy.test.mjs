import assert from "node:assert/strict";
import { test } from "node:test";
import { computeRisk } from "../../template/.kit/scripts/ci/risk.mjs";
import { REQUIRED_CHECKS } from "../../template/.kit/scripts/ci/github-repo-bootstrap.mjs";
import {
  automergeDecisionAfterRecalc,
  evaluateRequiredChecks,
  shouldArmAutomerge,
  shouldClearRevueOkOnSynchronize,
  shouldDisableAutomergeOnSynchronize,
  shouldSquashMergeNow,
  isRevueOkRequired,
  missingBaselinesCountAsCapturesDiff,
} from "../../template/.kit/scripts/ci/governance-policy.mjs";

/** @param {string[]} names @param {"success"|"failure"|"pending"} mode */
function checksFor(names, mode) {
  return names.map((name) => {
    if (mode === "pending") {
      return { name, status: "IN_PROGRESS", conclusion: null };
    }
    return {
      name,
      status: "COMPLETED",
      conclusion: mode === "success" ? "success" : "failure",
    };
  });
}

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

test("evaluateRequiredChecks : check rouge → pas ok", () => {
  const checks = checksFor(REQUIRED_CHECKS, "success");
  checks[0] = { name: REQUIRED_CHECKS[0], status: "COMPLETED", conclusion: "failure" };
  const r = evaluateRequiredChecks(checks, REQUIRED_CHECKS);
  assert.equal(r.ok, false);
  assert.match(r.reason || "", /^failed:/);
});

test("evaluateRequiredChecks : check manquant → pas ok", () => {
  const checks = checksFor(REQUIRED_CHECKS.slice(1), "success");
  const r = evaluateRequiredChecks(checks, REQUIRED_CHECKS);
  assert.equal(r.ok, false);
  assert.equal(r.reason, `missing:${REQUIRED_CHECKS[0]}`);
});

test("evaluateRequiredChecks : check en cours → pas ok", () => {
  const checks = checksFor(REQUIRED_CHECKS, "success");
  checks[2] = {
    name: REQUIRED_CHECKS[2],
    status: "IN_PROGRESS",
    conclusion: null,
  };
  const r = evaluateRequiredChecks(checks, REQUIRED_CHECKS);
  assert.equal(r.ok, false);
  assert.match(r.reason || "", /^pending:/);
});

test("shouldSquashMergeNow : rouge / manquant / en cours → pas de merge", () => {
  const risk = computeRisk({
    files: [{ path: "apps/web/src/components/Button.tsx" }],
  });
  assert.equal(risk.level, "green");

  const base = {
    risk,
    requiredChecks: REQUIRED_CHECKS,
    mergeStateStatus: "CLEAN",
    prState: "OPEN",
    eventName: "workflow_run",
    ciConclusion: "success",
  };

  const red = checksFor(REQUIRED_CHECKS, "success");
  red[0] = {
    name: REQUIRED_CHECKS[0],
    status: "COMPLETED",
    conclusion: "failure",
  };
  assert.equal(
    shouldSquashMergeNow({ ...base, checks: red }).merge,
    false,
  );

  const missing = checksFor(REQUIRED_CHECKS.slice(1), "success");
  assert.equal(
    shouldSquashMergeNow({ ...base, checks: missing }).merge,
    false,
  );

  const pending = checksFor(REQUIRED_CHECKS, "pending");
  assert.equal(
    shouldSquashMergeNow({ ...base, checks: pending }).merge,
    false,
  );
});

test("shouldSquashMergeNow : tous verts + 🟢 + à jour → merge", () => {
  const risk = computeRisk({
    files: [{ path: "apps/web/src/components/Button.tsx" }],
  });
  const decision = shouldSquashMergeNow({
    risk,
    checks: checksFor(REQUIRED_CHECKS, "success"),
    requiredChecks: REQUIRED_CHECKS,
    mergeStateStatus: "CLEAN",
    prState: "OPEN",
    eventName: "workflow_run",
    ciConclusion: "success",
  });
  assert.equal(decision.merge, true);
});
