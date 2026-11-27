#!/usr/bin/env node
/**
 * pnpm ci:local — repo kit (phardev-kit).
 *
 * Enchaîne : lint, typecheck, check:kit-lock, tests des zones touchées
 * (≤2 workers, db up/down si besoin), puis génération d'UNE combinaison
 * uniquement si la PR touche template/, copier.yml ou scripts/.
 *
 * Exclut : suite complète, e2e, ui:visual, builds Next.
 *
 * Env : CI_LOCAL_BASE, CI_LOCAL_REPORT, CI_LOCAL_SKIP_GENERATE=1
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { acquireCiLocalLock } from "../template/.kit/scripts/ci/ci-local-lock.mjs";
import {
  assertGitWorktreeClean,
  ciLocalHasFailure,
  formatCiLocalReport,
  kitNeedsGenerate,
} from "../template/.kit/scripts/ci/ci-local-report.mjs";
import { computeRisk } from "../template/.kit/scripts/ci/risk.mjs";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(repoRoot);

try {
  assertGitWorktreeClean(repoRoot);
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}

/** @type {import('../template/.kit/scripts/ci/ci-local-report.mjs').CiLocalStep[]} */
const steps = [];
const startedAt = new Date();
let release = () => {};

try {
  release = acquireCiLocalLock();
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}

process.on("exit", () => release());
process.on("SIGINT", () => {
  release();
  process.exit(130);
});

const baseRef = resolveBase();
const commitSha = git(["rev-parse", "HEAD"]).trim();
const changedPaths = listChangedPaths(baseRef);

console.log(`ci:local (kit) — commit ${commitSha.slice(0, 12)} base ${baseRef}`);
console.log(`ci:local (kit) — ${changedPaths.length} fichier(s) vs base`);

runStep("lint", () => pnpm(["lint"]));
runStep("typecheck", () => pnpm(["typecheck"]));
runStep("check:kit-lock", () => pnpm(["check:kit-lock"]));

const testScripts = kitTestScriptsForPaths(changedPaths);
runStep("tests (zones touchées)", () => {
  if (testScripts.length === 0) {
    return {
      ok: true,
      skipped: true,
      detail: "aucune zone de tests touchée",
    };
  }
  // test:ui includes ui-lab browser/screens (next-dev) → disposable DB (KIT-0015).
  const needsDb = testScripts.some((s) =>
    [
      "test:db",
      "test:core",
      "test:auth",
      "test:web",
      "test:api",
      "test:worker",
      "test:ui",
    ].includes(s),
  );
  if (needsDb) {
    const up = pnpm(["db:test:up"]);
    if (!up.ok) return { ...up, detail: "db:test:up exit" };
  }
  try {
    for (const script of testScripts) {
      const r = pnpm([script], {
        PHARDEV_TEST_CONCURRENCY: "2",
        // One up/down around the whole step — do not tear down between scripts.
        ...(needsDb ? { PHARDEV_SKIP_DB_TEST_DOWN: "1" } : {}),
      });
      if (!r.ok) return { ...r, detail: `${script} exit` };
    }
    return { ok: true, detail: testScripts.join(", ") };
  } finally {
    if (needsDb) pnpm(["db:test:down"]);
  }
});

const needsGenerate = kitNeedsGenerate(changedPaths);
const skipGenerateEnv = process.env.CI_LOCAL_SKIP_GENERATE === "1";
const doGenerate = needsGenerate && !skipGenerateEnv;

runStep("generate (web-api-worker-phardev)", () => {
  if (!doGenerate) {
    return {
      ok: true,
      skipped: true,
      detail: skipGenerateEnv
        ? "CI_LOCAL_SKIP_GENERATE=1"
        : "PR hors template/copier.yml/scripts",
    };
  }
  return runGenerateOnce();
});

const riskFiles = changedPaths.map((path) => {
  let patch = "";
  if (/package\.json$|pnpm-lock\.yaml$|pnpm-workspace\.yaml$/.test(path)) {
    patch = git(["diff", `${baseRef}...HEAD`, "--", path]);
  }
  return { path, patch };
});
const risk = computeRisk({
  files: riskFiles,
  prBody: process.env.GUARDRAILS_PR_BODY ?? "",
});

runStep("risk", () => ({
  ok: true,
  detail: `${risk.label} (${risk.level})`,
}));

const finishedAt = new Date();
const report = formatCiLocalReport({
  kind: "kit",
  commitSha,
  baseRef,
  startedAt,
  finishedAt,
  steps,
  risk: {
    level: risk.level,
    label: risk.label,
    reasons: risk.reasons,
  },
});

const reportPath =
  process.env.CI_LOCAL_REPORT || join(repoRoot, "ci-local-report.md");
writeFileSync(reportPath, report + "\n");
console.log("\n" + report);
console.log(`\nci:local (kit) — rapport écrit : ${reportPath}`);

const failed = ciLocalHasFailure(steps);
release();
process.exit(failed ? 1 : 0);

// ── helpers ──────────────────────────────────────────────────────────

/** @param {string} name @param {() => { ok: boolean, skipped?: boolean, detail?: string }} fn */
function runStep(name, fn) {
  const t0 = Date.now();
  console.log(`\n==> ${name}`);
  /** @type {{ ok: boolean, skipped?: boolean, detail?: string }} */
  let result;
  try {
    result = fn();
  } catch (err) {
    result = {
      ok: false,
      detail: err instanceof Error ? err.message : String(err),
    };
  }
  if (result.skipped && !(result.detail || "").trim()) {
    result = {
      ok: false,
      detail: "sauté sans raison (interdit — doit apparaître SAUTÉ — raison)",
    };
  }
  const ms = Date.now() - t0;
  steps.push({
    name,
    ok: result.ok,
    skipped: result.skipped,
    detail: result.detail,
    ms,
  });
  const mark = result.skipped
    ? `SAUTÉ — ${result.detail}`
    : result.ok
      ? "OK"
      : "FAIL";
  console.log(`<== ${name} ${mark} (${ms} ms)`);
}

function resolveBase() {
  if (process.env.CI_LOCAL_BASE) return process.env.CI_LOCAL_BASE;
  const r = spawnSync("git", ["rev-parse", "--verify", "origin/dev"], {
    encoding: "utf8",
  });
  if (r.status === 0) return "origin/dev";
  return "HEAD~1";
}

/** @param {string[]} args */
function git(args) {
  const r = spawnSync("git", args, {
    encoding: "utf8",
    cwd: repoRoot,
    maxBuffer: 32 * 1024 * 1024,
  });
  if (r.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${r.stderr || r.stdout}`);
  }
  return r.stdout ?? "";
}

/** @param {string} base */
function listChangedPaths(base) {
  try {
    return git(["diff", "--name-only", "--diff-filter=ACMR", `${base}...HEAD`])
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

/**
 * @param {string[]} args
 * @param {Record<string, string>} [env]
 */
function pnpm(args, env = {}) {
  const r = spawnSync("pnpm", args, {
    cwd: repoRoot,
    encoding: "utf8",
    env: { ...process.env, ...env },
    stdio: "inherit",
  });
  return {
    ok: r.status === 0,
    detail: r.status === 0 ? undefined : `exit ${r.status}`,
  };
}

/**
 * Map changed paths → pnpm test:* scripts (zones kit).
 * @param {string[]} paths
 * @returns {string[]}
 */
function kitTestScriptsForPaths(paths) {
  /** @type {Set<string>} */
  const scripts = new Set();
  for (const p of paths) {
    const n = p.replace(/\\/g, "/");
    if (
      n.startsWith("tests/db/") ||
      n.startsWith("template/packages/db/") ||
      n.includes("/crypto/")
    ) {
      scripts.add("test:db");
    }
    if (n.startsWith("tests/auth/") || n.startsWith("template/packages/auth/")) {
      scripts.add("test:auth");
    }
    if (
      n.startsWith("tests/core/") ||
      n.startsWith("template/packages/core/")
    ) {
      scripts.add("test:core");
    }
    if (
      n.startsWith("tests/api/") ||
      n.startsWith("template/apps/api/")
    ) {
      scripts.add("test:api");
    }
    if (
      n.startsWith("tests/web/") ||
      n.startsWith("template/apps/web/")
    ) {
      scripts.add("test:web");
    }
    if (
      n.startsWith("tests/worker/") ||
      n.startsWith("template/apps/worker/")
    ) {
      scripts.add("test:worker");
    }
    if (n.startsWith("tests/ui/") || n.startsWith("template/packages/ui/")) {
      scripts.add("test:ui");
    }
    if (
      n.startsWith("tests/ci/") ||
      n.startsWith("template/.kit/scripts/ci/") ||
      n.startsWith("template/.kit/scripts/e2e/") ||
      n.startsWith("scripts/ci-local")
    ) {
      scripts.add("test:ci");
    }
  }
  return [...scripts].toSorted();
}

/** Une combinaison : web+api+worker / hosting=phardev — puis ci:local projet. */
function runGenerateOnce() {
  const outBase = mkdtempSync(join(tmpdir(), "phardev-kit-ci-local-"));
  const outDir = join(outBase, "web-api-worker-phardev");
  try {
    const copier = spawnSync(
      "copier",
      [
        "copy",
        repoRoot,
        outDir,
        "--vcs-ref",
        "HEAD",
        "--defaults",
        "--data",
        "project_name=kit-test-full",
        "--data",
        "hosting=phardev",
        "--data",
        'apps=["web", "api", "worker"]',
        "--data",
        "domain=example.local",
        "--data",
        "preset_site_public=false",
      ],
      { cwd: repoRoot, stdio: "inherit" },
    );
    if (copier.status !== 0) {
      return { ok: false, detail: "copier copy failed" };
    }
    const install = spawnSync("pnpm", ["install"], {
      cwd: outDir,
      stdio: "inherit",
    });
    if (install.status !== 0) {
      return { ok: false, detail: "pnpm install failed" };
    }
    // Git minimal pour budgets/guardrails/risk dans le projet généré.
    spawnSync("git", ["init"], { cwd: outDir, stdio: "inherit" });
    spawnSync("git", ["config", "user.email", "ci@phardev.local"], {
      cwd: outDir,
    });
    spawnSync("git", ["config", "user.name", "phardev-kit-ci"], {
      cwd: outDir,
    });
    spawnSync("git", ["add", "-A"], { cwd: outDir, stdio: "inherit" });
    spawnSync("git", ["commit", "-m", "generated base"], {
      cwd: outDir,
      stdio: "inherit",
    });
    const local = spawnSync("pnpm", ["ci:local"], {
      cwd: outDir,
      stdio: "inherit",
      env: {
        ...process.env,
        CI_LOCAL_BASE: "HEAD",
        CI_LOCAL_SKIP_LOCK: "1",
        CI_LOCAL_REPORT: join(outDir, "ci-local-report.md"),
      },
    });
    return {
      ok: local.status === 0,
      detail:
        local.status === 0
          ? "generate + ci:local projet OK"
          : "ci:local projet failed",
    };
  } finally {
    rmSync(outBase, { recursive: true, force: true });
  }
}
