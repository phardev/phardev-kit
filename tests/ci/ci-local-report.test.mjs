import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  appsFromPaths,
  assertGitWorktreeClean,
  ciLocalHasFailure,
  formatCiLocalReport,
  formatStepStatus,
  integrationPackageTargets,
  packagesFromPaths,
} from "../../template/.kit/scripts/ci/ci-local-report.mjs";

test("packagesFromPaths / appsFromPaths détectent les cibles monorepo", () => {
  assert.deepEqual(
    packagesFromPaths([
      "packages/auth/src/a.ts",
      "packages/db/src/b.ts",
      "apps/web/src/c.ts",
    ]),
    ["auth", "db"],
  );
  assert.deepEqual(
    appsFromPaths([
      "apps/web/src/c.ts",
      "apps/api/src/d.ts",
      "packages/auth/src/a.ts",
      "apps/web/package.json",
    ]),
    ["api", "web"],
  );
  assert.deepEqual(appsFromPaths(["README.md"]), []);
});

test("integrationPackageTargets pulls auth when db is touched (#109 / 028)", () => {
  assert.deepEqual(integrationPackageTargets(["db"]), ["packages/auth/src", "packages/db/src"]);
  assert.deepEqual(integrationPackageTargets(["auth"]), ["packages/auth/src"]);
  assert.deepEqual(integrationPackageTargets(["auth", "db"]), [
    "packages/auth/src",
    "packages/db/src",
  ]);
  assert.deepEqual(integrationPackageTargets(["core"]), ["packages/core/src"]);
  assert.deepEqual(integrationPackageTargets([]), []);
});

test("assertGitWorktreeClean refuse un tree dirty (SHA ≠ fichiers)", () => {
  const dir = mkdtempSync(join(tmpdir(), "ci-local-dirty-"));
  try {
    spawnSync("git", ["init"], { cwd: dir, encoding: "utf8" });
    spawnSync("git", ["config", "user.email", "ci@test"], { cwd: dir });
    spawnSync("git", ["config", "user.name", "ci"], { cwd: dir });
    writeFileSync(join(dir, "a.txt"), "ok\n");
    spawnSync("git", ["add", "a.txt"], { cwd: dir });
    spawnSync("git", ["commit", "-m", "base"], { cwd: dir });
    assert.doesNotThrow(() => assertGitWorktreeClean(dir));

    writeFileSync(join(dir, "a.txt"), "dirty\n");
    assert.throws(
      () => assertGitWorktreeClean(dir),
      /modifications non commitées/,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("un contrôle en échec → ciLocalHasFailure + verdict ROUGE", () => {
  const steps = [
    { name: "lint", ok: true, ms: 1 },
    { name: "knip", ok: false, detail: "exit 1", ms: 2 },
  ];
  assert.equal(ciLocalHasFailure(steps), true);
  const report = formatCiLocalReport({
    kind: "project",
    commitSha: "abc",
    baseRef: "origin/dev",
    startedAt: new Date("2026-01-01T00:00:00Z"),
    finishedAt: new Date("2026-01-01T00:00:01Z"),
    steps,
  });
  assert.match(report, /\*\*Verdict :\*\* ❌ ROUGE/);
  assert.match(report, /\| knip \| ❌ KO \|/);
});

test("contrôle sauté → « SAUTÉ — raison » (jamais silencieux)", () => {
  const skipped = {
    name: "budgets",
    ok: true,
    skipped: true,
    detail: "aucun fichier touché",
    ms: 0,
  };
  assert.equal(formatStepStatus(skipped), "SAUTÉ — aucun fichier touché");
  assert.equal(ciLocalHasFailure([skipped]), false);

  const silent = { name: "x", ok: true, skipped: true, ms: 0 };
  assert.equal(formatStepStatus(silent), "SAUTÉ — raison manquante");
  assert.equal(ciLocalHasFailure([silent]), true);

  const report = formatCiLocalReport({
    kind: "kit",
    commitSha: "def",
    baseRef: "origin/dev",
    startedAt: new Date("2026-01-01T00:00:00Z"),
    finishedAt: new Date("2026-01-01T00:00:01Z"),
    steps: [skipped],
  });
  assert.match(report, /SAUTÉ — aucun fichier touché/);
  assert.match(report, /\*\*Verdict :\*\* ✅ VERT/);
});
