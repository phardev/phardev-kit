import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateSemgrepRun } from "../../template/.kit/scripts/ci/semgrep-outcome.mjs";
import { aggregateSecurityOutcomes } from "../../template/.kit/scripts/ci/security-aggregate.mjs";

test("semgrep exit 0 + résultats → clean (ok)", () => {
  const r = evaluateSemgrepRun({ exitCode: 0, resultsFileExists: true });
  assert.equal(r.ok, true);
  assert.equal(r.kind, "clean");
});

test("semgrep exit 1 + résultats → findings (échec étape, pas plantage)", () => {
  const r = evaluateSemgrepRun({ exitCode: 1, resultsFileExists: true });
  assert.equal(r.ok, false);
  assert.equal(r.kind, "findings");
});

test("semgrep exit hors {0,1} → plantage", () => {
  for (const code of [2, 4, 7, 13]) {
    const r = evaluateSemgrepRun({ exitCode: code, resultsFileExists: true });
    assert.equal(r.ok, false, `exit ${code}`);
    assert.equal(r.kind, "crash", `exit ${code}`);
  }
});

test("absence fichier résultats → plantage (même si exit 0 — anti faux vert)", () => {
  const r = evaluateSemgrepRun({ exitCode: 0, resultsFileExists: false });
  assert.equal(r.ok, false);
  assert.equal(r.kind, "crash");
  assert.equal(r.detail, "missing-results");
});

test("plantage simulé → OUTCOME_SEMGREP=failure → agrégat security rouge", () => {
  const crash = evaluateSemgrepRun({ exitCode: 2, resultsFileExists: false });
  assert.equal(crash.kind, "crash");
  assert.equal(crash.ok, false);

  const agg = aggregateSecurityOutcomes({
    OUTCOME_GITLEAKS: "success",
    OUTCOME_OSV: "success",
    OUTCOME_SEMGREP: "failure",
    OUTCOME_SHELL: "success",
  });
  assert.equal(agg.ok, false);
  assert.deepEqual(agg.failed, ["semgrep"]);
});
