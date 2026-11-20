/**
 * Contrats CLI de run-semgrep.sh + 3 cas (clean / findings / plantage).
 * Le scan réel utilise une règle locale (pas le registre) si `semgrep` est dispo.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { evaluateSemgrepRun } from "../../template/.kit/scripts/ci/semgrep-outcome.mjs";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const runSemgrepSh = join(
  repoRoot,
  "template/.kit/scripts/ci/run-semgrep.sh",
);

const LOCAL_RULE = `
rules:
  - id: phardev.test.marker
    message: "test marker"
    languages: [javascript]
    severity: ERROR
    pattern: SEMGREP_TEST_MARKER
`;

function resolveSemgrepBin() {
  const which = spawnSync("which", ["semgrep"], { encoding: "utf8" });
  if (which.status === 0 && which.stdout.trim()) return which.stdout.trim();
  const pinned = "/private/tmp/semgrep-pin/verify/bin/semgrep";
  const probe = spawnSync(pinned, ["--version"], { encoding: "utf8" });
  if (probe.status === 0) return pinned;
  return null;
}

/**
 * @param {string} bin
 * @param {string} targetDir
 * @param {string} configPath
 * @param {string} resultsPath
 */
function runScan(bin, targetDir, configPath, resultsPath) {
  return spawnSync(
    bin,
    [
      "scan",
      `--config=${configPath}`,
      "--error",
      "--metrics=off",
      `--json-output=${resultsPath}`,
      targetDir,
    ],
    { encoding: "utf8" },
  );
}

test("run-semgrep.sh: semgrep scan + --error + --metrics=off, sans --no-suppress-errors", () => {
  const src = readFileSync(runSemgrepSh, "utf8");
  // Invocation réelle uniquement (les commentaires peuvent citer le flag interdit).
  const invoke = src.match(/semgrep scan \\\n(?:.*\\\n)*.*/);
  assert.ok(invoke, "bloc semgrep scan introuvable");
  const cmd = invoke[0];
  assert.match(cmd, /^semgrep scan \\/);
  assert.match(cmd, /--error \\/);
  assert.match(cmd, /--metrics=off \\/);
  assert.match(cmd, /--json-output=/);
  assert.doesNotMatch(cmd, /--no-suppress-errors/);
  assert.doesNotMatch(cmd, /semgrep ci\b/);
});

test("cas 1 — aucun finding → vert (exit 0 + JSON)", () => {
  const bin = resolveSemgrepBin();
  if (!bin) {
    // Fallback logique (CI kit sans binaire) — le scan réel tourne dans generate.
    const r = evaluateSemgrepRun({ exitCode: 0, resultsFileExists: true });
    assert.equal(r.ok, true);
    assert.equal(r.kind, "clean");
    return;
  }

  const dir = mkdtempSync(join(tmpdir(), "semgrep-clean-"));
  const configPath = join(dir, "rule.yaml");
  const resultsPath = join(dir, "out.json");
  const target = join(dir, "src");
  mkdirSync(target);
  writeFileSync(configPath, LOCAL_RULE);
  writeFileSync(join(target, "ok.js"), "const x = 1;\n");

  const proc = runScan(bin, target, configPath, resultsPath);
  assert.ok(
    proc.status === 0 || proc.status === 1,
    `unexpected exit ${proc.status}: ${proc.stderr || proc.stdout}`,
  );
  // Sans marqueur → exit 0
  assert.equal(proc.status, 0, proc.stderr || proc.stdout);
  const raw = readFileSync(resultsPath, "utf8");
  JSON.parse(raw);
  const r = evaluateSemgrepRun({
    exitCode: proc.status ?? 2,
    resultsFileExists: true,
  });
  assert.equal(r.ok, true);
  assert.equal(r.kind, "clean");
});

test("cas 2 — un finding → rouge (exit 1 + JSON)", () => {
  const bin = resolveSemgrepBin();
  if (!bin) {
    const r = evaluateSemgrepRun({ exitCode: 1, resultsFileExists: true });
    assert.equal(r.ok, false);
    assert.equal(r.kind, "findings");
    return;
  }

  const dir = mkdtempSync(join(tmpdir(), "semgrep-find-"));
  const configPath = join(dir, "rule.yaml");
  const resultsPath = join(dir, "out.json");
  const target = join(dir, "src");
  mkdirSync(target);
  writeFileSync(configPath, LOCAL_RULE);
  writeFileSync(join(target, "bad.js"), "const SEMGREP_TEST_MARKER = 1;\n");

  const proc = runScan(bin, target, configPath, resultsPath);
  assert.equal(proc.status, 1, proc.stderr || proc.stdout);
  JSON.parse(readFileSync(resultsPath, "utf8"));
  const r = evaluateSemgrepRun({
    exitCode: proc.status ?? 2,
    resultsFileExists: true,
  });
  assert.equal(r.ok, false);
  assert.equal(r.kind, "findings");
});

test("cas 3 — plantage simulé (JSON absent) → rouge", () => {
  const r = evaluateSemgrepRun({ exitCode: 0, resultsFileExists: false });
  assert.equal(r.ok, false);
  assert.equal(r.kind, "crash");
  assert.equal(r.detail, "missing-results");
});
