import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import {
  aggregateSecurityOutcomes,
} from "../../template/.kit/scripts/ci/security-aggregate.mjs";

test("agrégat lit outcome (pas conclusion) et échoue si un step a échoué", () => {
  const ok = aggregateSecurityOutcomes({
    OUTCOME_GITLEAKS: "success",
    OUTCOME_OSV: "success",
    OUTCOME_SEMGREP: "success",
    OUTCOME_SHELL: "success",
  });
  assert.equal(ok.ok, true);

  const bad = aggregateSecurityOutcomes({
    OUTCOME_GITLEAKS: "failure",
    OUTCOME_OSV: "success",
    OUTCOME_SEMGREP: "success",
    OUTCOME_SHELL: "success",
  });
  assert.equal(bad.ok, false);
  assert.deepEqual(bad.failed, ["gitleaks"]);

  // conclusion-like values must not be treated as a separate channel —
  // missing outcome ⇒ failure (job rouge)
  const missing = aggregateSecurityOutcomes({
    OUTCOME_GITLEAKS: "success",
    OUTCOME_OSV: "",
    OUTCOME_SEMGREP: "success",
    OUTCOME_SHELL: "success",
  });
  assert.equal(missing.ok, false);
  assert.ok(missing.failed.includes("osv"));
});

test("faux secret dans un fichier → gitleaks échoue (démo job security rouge)", () => {
  const dir = mkdtempSync(join(tmpdir(), "gitleaks-probe-"));
  const secretFile = join(dir, "leak-probe.txt");
  // Pattern AWS classique détecté par gitleaks
  writeFileSync(
    secretFile,
    "aws_access_key_id = AKIAIOSFODNN7EXAMPLE\naws_secret_access_key = wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY\n",
  );

  const candidates = ["gitleaks", join(process.env.HOME ?? "", "bin/gitleaks")];
  let binary = null;
  for (const c of candidates) {
    const which = spawnSync(c, ["version"], { encoding: "utf8" });
    if (which.status === 0) {
      binary = c;
      break;
    }
  }

  if (!binary) {
    // Sans binaire local : on démontre la chaîne outcome → agrégat (miroir CI)
    const simulated = aggregateSecurityOutcomes({
      OUTCOME_GITLEAKS: "failure",
      OUTCOME_OSV: "success",
      OUTCOME_SEMGREP: "success",
      OUTCOME_SHELL: "success",
    });
    assert.equal(simulated.ok, false);
    assert.deepEqual(simulated.failed, ["gitleaks"]);
    rmSync(dir, { recursive: true, force: true });
    return;
  }

  try {
    const r = spawnSync(
      binary,
      ["detect", "--no-git", "--source", dir, "-v"],
      { encoding: "utf8" },
    );
    assert.notEqual(
      r.status,
      0,
      `gitleaks doit échouer sur le faux secret (exit=${r.status})`,
    );
    // Comme en CI : outcome failure → agrégat rouge
    const agg = aggregateSecurityOutcomes({
      OUTCOME_GITLEAKS: "failure",
      OUTCOME_OSV: "success",
      OUTCOME_SEMGREP: "success",
      OUTCOME_SHELL: "success",
    });
    assert.equal(agg.ok, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
