import assert from "node:assert/strict";
import { test } from "node:test";
import { computeRisk } from "../../template/.kit/scripts/ci/risk.mjs";
import {
  GITHUB_ACTIONS_INTEGRATION_ID,
  REQUIRED_CHECKS,
} from "../../template/.kit/scripts/ci/github-repo-bootstrap.mjs";
import {
  automergeDecisionAfterRecalc,
  CI_WORKFLOW_PATH,
  evaluateRequiredChecks,
  expectedWorkflowPathForCheck,
  GOVERNANCE_WORKFLOW_PATH,
  shouldArmAutomerge,
  shouldAttemptSquashMerge,
  shouldClearRevueOkOnSynchronize,
  shouldDisableAutomergeOnSynchronize,
  shouldSquashMergeNow,
  isRevueOkRequired,
} from "../../template/.kit/scripts/ci/governance-policy.mjs";
import {
  extractActionsRunId,
  normalizeCheckRollup,
} from "../../template/.kit/scripts/ci/automerge.mjs";

/**
 * @param {string[]} names
 * @param {"success"|"failure"|"pending"} mode
 */
function checksFor(names, mode) {
  return names.map((name) => {
    const base = {
      name,
      appId: GITHUB_ACTIONS_INTEGRATION_ID,
      workflowPath: expectedWorkflowPathForCheck(name),
    };
    if (mode === "pending") {
      return { ...base, status: "IN_PROGRESS", conclusion: null };
    }
    return {
      ...base,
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
    files: [{ path: "docs/recette/jalon.md" }],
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
    files: [{ path: "docs/recette/jalon.md" }],
  });
  const decision = automergeDecisionAfterRecalc(green, green);
  assert.equal(decision.armAuto, true);
});

test("chemin UI → revue-ok requis même en 🟢", () => {
  const risk = computeRisk({
    files: [{ path: "apps/web/src/components/Button.tsx" }],
  });
  assert.equal(risk.level, "green");
  assert.equal(isRevueOkRequired(risk), true);
  assert.equal(risk.requireRevueOk, true);
  assert.equal(risk.allowAutomerge, false);
});

test("PR docs → revue-ok non requis", () => {
  const risk = computeRisk({
    files: [{ path: "docs/ci/bootstrap.md" }],
  });
  assert.equal(risk.requireRevueOk, false);
  assert.equal(isRevueOkRequired(risk), false);
  assert.equal(risk.allowAutomerge, true);
});

test("evaluateRequiredChecks : check rouge → pas ok", () => {
  const checks = checksFor(REQUIRED_CHECKS, "success");
  checks[0] = {
    ...checks[0],
    name: REQUIRED_CHECKS[0],
    status: "COMPLETED",
    conclusion: "failure",
  };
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
    ...checks[2],
    name: REQUIRED_CHECKS[2],
    status: "IN_PROGRESS",
    conclusion: null,
  };
  const r = evaluateRequiredChecks(checks, REQUIRED_CHECKS);
  assert.equal(r.ok, false);
  assert.match(r.reason || "", /^pending:/);
});

test("homonyme d'une autre app → ignoré (missing) → pas de merge", () => {
  const checks = checksFor(REQUIRED_CHECKS, "success");
  checks[0] = {
    ...checks[0],
    appId: 99999,
  };
  const r = evaluateRequiredChecks(checks, REQUIRED_CHECKS);
  assert.equal(r.ok, false);
  assert.equal(r.reason, `missing:${REQUIRED_CHECKS[0]}`);

  const risk = computeRisk({
    files: [{ path: "docs/recette/jalon.md" }],
  });
  assert.equal(
    shouldSquashMergeNow({
      risk,
      checks,
      requiredChecks: REQUIRED_CHECKS,
      mergeStateStatus: "CLEAN",
      prState: "OPEN",
      eventName: "workflow_run",
      ciConclusion: "success",
    }).merge,
    false,
  );
});

test("homonyme d'un autre workflow → ignoré (missing) → pas de merge", () => {
  const checks = checksFor(REQUIRED_CHECKS, "success");
  checks[0] = {
    ...checks[0],
    workflowPath: ".github/workflows/nightly.yml",
  };
  assert.equal(checks[0].workflowPath !== CI_WORKFLOW_PATH, true);
  const r = evaluateRequiredChecks(checks, REQUIRED_CHECKS);
  assert.equal(r.ok, false);
  assert.equal(r.reason, `missing:${REQUIRED_CHECKS[0]}`);

  const risk = computeRisk({
    files: [{ path: "docs/recette/jalon.md" }],
  });
  assert.equal(
    shouldSquashMergeNow({
      risk,
      checks,
      requiredChecks: REQUIRED_CHECKS,
      mergeStateStatus: "CLEAN",
      prState: "OPEN",
      eventName: "workflow_run",
      ciConclusion: "success",
    }).merge,
    false,
  );
});

test("risk / revue-ok attendent governance.yml", () => {
  assert.equal(expectedWorkflowPathForCheck("risk"), GOVERNANCE_WORKFLOW_PATH);
  assert.equal(
    expectedWorkflowPathForCheck("revue-ok"),
    GOVERNANCE_WORKFLOW_PATH,
  );
  assert.equal(expectedWorkflowPathForCheck("quality"), CI_WORKFLOW_PATH);
});

test("shouldSquashMergeNow : rouge / manquant / en cours → pas de merge", () => {
  const risk = computeRisk({
    files: [{ path: "docs/recette/jalon.md" }],
  });
  assert.equal(risk.level, "green");
  assert.equal(risk.allowAutomerge, true);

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
    ...red[0],
    status: "COMPLETED",
    conclusion: "failure",
  };
  assert.equal(shouldSquashMergeNow({ ...base, checks: red }).merge, false);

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

test("shouldSquashMergeNow : tous verts + 🟢 docs → merge", () => {
  const risk = computeRisk({
    files: [{ path: "docs/recette/jalon.md" }],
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

test("shouldSquashMergeNow : composant UI → pas d'automerge", () => {
  const risk = computeRisk({
    files: [{ path: "apps/web/src/components/Button.tsx" }],
  });
  assert.equal(risk.allowAutomerge, false);
  assert.equal(
    shouldSquashMergeNow({
      risk,
      checks: checksFor(REQUIRED_CHECKS, "success"),
      requiredChecks: REQUIRED_CHECKS,
      mergeStateStatus: "CLEAN",
      prState: "OPEN",
      eventName: "workflow_run",
      ciConclusion: "success",
    }).merge,
    false,
  );
});

test("sha vérifié ≠ tête actuelle → aucun merge", () => {
  const gate = shouldAttemptSquashMerge("aaa111", "bbb222");
  assert.equal(gate.ok, false);
  assert.equal(gate.reason, "head-moved");
  assert.equal(shouldAttemptSquashMerge("abc", "abc").ok, true);
});

test("normalizeCheckRollup enrichit appId + workflowPath via run id", () => {
  const normalized = normalizeCheckRollup(
    [
      {
        name: "quality",
        status: "completed",
        conclusion: "success",
        app: { id: GITHUB_ACTIONS_INTEGRATION_ID },
        html_url: "https://github.com/o/r/actions/runs/42/job/1",
      },
    ],
    { "42": CI_WORKFLOW_PATH },
  );
  assert.equal(normalized[0]?.appId, GITHUB_ACTIONS_INTEGRATION_ID);
  assert.equal(normalized[0]?.workflowPath, CI_WORKFLOW_PATH);
  assert.equal(normalized[0]?.status, "COMPLETED");
  assert.equal(extractActionsRunId("https://x/actions/runs/99/job/2"), "99");
});
