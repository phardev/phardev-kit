#!/usr/bin/env node
/**
 * pnpm ci:local — miroir local de ci.yml (projet généré).
 *
 * Enchaîne : lint, lint:schema, typecheck, knip, budgets, guardrails,
 * pagination, kit-guards, security (gitleaks+osv+semgrep+shell), tests
 * unit/intégration des packages **et apps** touchés (≤2 workers, db up/down),
 * risque. Apps : globs `apps/<name>/src` pour `*.unit.test.ts` (#95).
 *
 * Exclut : suite complète monorepo, build Next, e2e.
 *
 * Env :
 *   CI_LOCAL_BASE — ref git de base (défaut : origin/dev)
 *   CI_LOCAL_REPORT — chemin fichier rapport (défaut : stdout + ci-local-report.md)
 *   PHARDEV_TEST_CONCURRENCY — max workers vitest (plafond 2 ici)
 *   GUARDRAILS_PR_BODY — corps PR pour justifications (optionnel)
 */
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { acquireCiLocalLock } from "./ci-local-lock.mjs";
import {
  assertGitWorktreeClean,
  ciLocalHasFailure,
  formatCiLocalReport,
  appsFromPaths,
  integrationPackageTargets,
  packagesFromPaths,
} from "./ci-local-report.mjs";
import { computeRisk } from "./risk.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
process.chdir(root);

try {
  assertGitWorktreeClean(root);
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}

const GITLEAKS_VER = "8.30.1";
const GITLEAKS_LINUX =
  "551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb";
const OSV_VER = "v2.7.1";
const OSV_LINUX =
  "fb7dab19a8bd9bbe5c3189f09d4b7ee1820c9553a23bac202648a56efd2f6ee8";

/** @type {import('./ci-local-report.mjs').CiLocalStep[]} */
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

console.log(`ci:local — commit ${commitSha.slice(0, 12)} base ${baseRef}`);
console.log(`ci:local — ${changedPaths.length} fichier(s) vs base`);

await runStep("lint", () => pnpm(["lint"]));
await runStep("lint:schema", () => pnpm(["lint:schema"]));
await runStep("typecheck", () => pnpm(["typecheck"]));
await runStep("knip", () => pnpm(["knip"]));

await runStep("budgets", () => {
  if (changedPaths.length === 0) {
    return { ok: true, skipped: true, detail: "aucun fichier touché" };
  }
  const file = join(tmpdir(), `phardev-budgets-${process.pid}.txt`);
  writeFileSync(file, changedPaths.join("\n") + "\n");
  return pnpm(["ci:budgets"], { BUDGETS_FILES_FILE: file });
});

await runStep("guardrails", () => {
  const diff = git(["diff", `${baseRef}...HEAD`]);
  if (!diff.trim()) {
    return { ok: true, skipped: true, detail: "diff vide" };
  }
  const file = join(tmpdir(), `phardev-guardrails-${process.pid}.diff`);
  writeFileSync(file, diff);
  return pnpm(["ci:guardrails"], {
    GUARDRAILS_DIFF_FILE: file,
    GUARDRAILS_PR_BODY: process.env.GUARDRAILS_PR_BODY ?? "",
  });
});

await runStep("pagination", () =>
  pnpm(["ci:pagination"], {
    GUARDRAILS_PR_BODY: process.env.GUARDRAILS_PR_BODY ?? "",
  }),
);

await runStep("kit-guards", () => {
  // check-skills-exposure BEFORE expose-skills (#126 / 041): a divergent
  // committed copy must fail CI, not be silently healed by expose.
  const r1 = pnpm(["check-skills-exposure"]);
  if (!r1.ok) return r1;
  const r2 = pnpm(["check-kit-lock"]);
  if (!r2.ok) return r2;
  const r3 = pnpm(["ci:reserved-checks"]);
  if (!r3.ok) return r3;
  const r4 = pnpm(["expose-skills"]);
  if (!r4.ok) return r4;
  const r5 = pnpm(["check-reference"], {
    KIT_REFERENCE_BASE: baseRef,
  });
  if (!r5.ok) return r5;
  return pnpm(["check-integrations-docs"]);
});

await runStep("security", () => runSecurity());

const pkgs = packagesFromPaths(changedPaths);
const apps = appsFromPaths(changedPaths);
const workers = Math.min(2, Number(process.env.PHARDEV_TEST_CONCURRENCY) || 2);
const unitTargets = [
  ...pkgs.map((p) => `packages/${p}/src`),
  ...apps.map((a) => `apps/${a}/src`),
];

await runStep("test:unit (packages/apps touchés)", () => {
  if (unitTargets.length === 0) {
    return {
      ok: true,
      skipped: true,
      detail: "aucun package ni app touché",
    };
  }
  return runCmd(
    "pnpm",
    [
      "exec",
      "vitest",
      "run",
      "--config",
      "vitest.unit.config.ts",
      `--maxWorkers=${workers}`,
      ...unitTargets,
    ],
    { PHARDEV_TEST_CONCURRENCY: String(workers) },
  );
});

await runStep("test:integration (packages touchés)", () => {
  const targets = integrationPackageTargets(pkgs);
  if (targets.length === 0) {
    return {
      ok: true,
      skipped: true,
      detail: "aucun package touché",
    };
  }
  const up = pnpm(["db:test:up"]);
  if (!up.ok) return up;
  try {
    return runCmd(
      "pnpm",
      [
        "exec",
        "vitest",
        "run",
        "--config",
        "vitest.integration.config.ts",
        `--maxWorkers=${workers}`,
        ...targets,
      ],
      { PHARDEV_TEST_CONCURRENCY: String(workers) },
    );
  } finally {
    pnpm(["db:test:down"]);
  }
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

await runStep("risk", () => ({
  ok: true,
  detail: `${risk.label} (${risk.level})`,
}));

const finishedAt = new Date();
const report = formatCiLocalReport({
  kind: "project",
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
  process.env.CI_LOCAL_REPORT || join(root, "ci-local-report.md");
writeFileSync(reportPath, report + "\n");
console.log("\n" + report);
console.log(`\nci:local — rapport écrit : ${reportPath}`);

const failed = ciLocalHasFailure(steps);
release();
process.exit(failed ? 1 : 0);

// ── helpers ──────────────────────────────────────────────────────────

/** @param {string} name @param {() => { ok: boolean, skipped?: boolean, detail?: string } | Promise<{ ok: boolean, skipped?: boolean, detail?: string }>} fn */
async function runStep(name, fn) {
  const t0 = Date.now();
  console.log(`\n==> ${name}`);
  /** @type {{ ok: boolean, skipped?: boolean, detail?: string }} */
  let result;
  try {
    result = await fn();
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
  // Continue toutes les étapes pour un rapport complet (agrégat en fin).
}

function resolveBase() {
  if (process.env.CI_LOCAL_BASE) return process.env.CI_LOCAL_BASE;
  const r = spawnSync("git", ["rev-parse", "--verify", "origin/dev"], {
    encoding: "utf8",
  });
  if (r.status === 0) return "origin/dev";
  const r2 = spawnSync("git", ["rev-parse", "--verify", "HEAD~1"], {
    encoding: "utf8",
  });
  if (r2.status === 0) return "HEAD~1";
  return "HEAD";
}

/** @param {string[]} args */
function git(args) {
  const r = spawnSync("git", args, {
    encoding: "utf8",
    cwd: root,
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
  return runCmd("pnpm", args, env);
}

/**
 * @param {string} cmd
 * @param {string[]} args
 * @param {Record<string, string>} [env]
 */
function runCmd(cmd, args, env = {}) {
  const r = spawnSync(cmd, args, {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, ...env },
    stdio: "inherit",
  });
  return {
    ok: r.status === 0,
    detail: r.status === 0 ? undefined : `exit ${r.status}`,
  };
}

function runSecurity() {
  const binDir = join(tmpdir(), "phardev-ci-bins");
  mkdirSync(binDir, { recursive: true });
  const gitleaks = ensureGitleaks(binDir);
  const osv = ensureOsv(binDir);

  const g = spawnSync(gitleaks, ["detect", "--source", ".", "-v"], {
    cwd: root,
    stdio: "inherit",
  });
  const gitleaksOk = g.status === 0;

  // Miroir generate (lockfile) + ci.yml (recursive) : recursive couvre les deux.
  const o = spawnSync(
    osv,
    ["--lockfile=pnpm-lock.yaml", "--recursive", "."],
    { cwd: root, stdio: "inherit" },
  );
  const osvOk = o.status === 0;

  chmodSync(join(root, ".kit/scripts/ci/run-semgrep.sh"), 0o755);
  const s = spawnSync("bash", [".kit/scripts/ci/run-semgrep.sh", "."], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
  const semgrepOk = s.status === 0;

  const sh = pnpm(["ci:shell-eval"]);
  const shellOk = sh.ok;

  const aggEnv = {
    OUTCOME_GITLEAKS: gitleaksOk ? "success" : "failure",
    OUTCOME_OSV: osvOk ? "success" : "failure",
    OUTCOME_SEMGREP: semgrepOk ? "success" : "failure",
    OUTCOME_SHELL: shellOk ? "success" : "failure",
  };
  const agg = spawnSync(
    "node",
    [".kit/scripts/ci/security-aggregate.mjs"],
    {
      cwd: root,
      encoding: "utf8",
      env: { ...process.env, ...aggEnv },
      stdio: "inherit",
    },
  );
  return {
    ok: agg.status === 0,
    detail: Object.entries(aggEnv)
      .map(([k, v]) => `${k}=${v}`)
      .join(" "),
  };
}

/** @param {string} binDir */
function ensureGitleaks(binDir) {
  const out = join(binDir, "gitleaks");
  if (existsSync(out)) return out;
  const { asset, expected } = gitleaksAsset();
  const tgz = join(binDir, "gitleaks.tgz");
  curl(
    `https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VER}/${asset}`,
    tgz,
  );
  assertSha256(tgz, expected, "gitleaks", asset);
  spawnSync("tar", ["-xzf", tgz, "-C", binDir, "gitleaks"], {
    stdio: "inherit",
  });
  chmodSync(out, 0o755);
  return out;
}

/** @param {string} binDir */
function ensureOsv(binDir) {
  const out = join(binDir, "osv-scanner");
  if (existsSync(out)) return out;
  const { asset, expected } = osvAsset();
  curl(
    `https://github.com/google/osv-scanner/releases/download/${OSV_VER}/${asset}`,
    out,
  );
  assertSha256(out, expected, "osv", asset);
  chmodSync(out, 0o755);
  return out;
}

function gitleaksAsset() {
  if (process.platform === "linux" && process.arch === "x64") {
    return {
      asset: `gitleaks_${GITLEAKS_VER}_linux_x64.tar.gz`,
      expected: GITLEAKS_LINUX,
    };
  }
  if (process.platform === "darwin" && process.arch === "arm64") {
    // Checksum fetched at install time from official checksums file.
    return {
      asset: `gitleaks_${GITLEAKS_VER}_darwin_arm64.tar.gz`,
      expected: process.env.CI_LOCAL_GITLEAKS_SHA ?? "",
    };
  }
  if (process.platform === "darwin" && process.arch === "x64") {
    return {
      asset: `gitleaks_${GITLEAKS_VER}_darwin_x64.tar.gz`,
      expected: process.env.CI_LOCAL_GITLEAKS_SHA ?? "",
    };
  }
  throw new Error(
    `ci:local — plateforme non supportée pour gitleaks (${process.platform}/${process.arch})`,
  );
}

function osvAsset() {
  if (process.platform === "linux" && process.arch === "x64") {
    return { asset: "osv-scanner_linux_amd64", expected: OSV_LINUX };
  }
  if (process.platform === "darwin" && process.arch === "arm64") {
    return {
      asset: "osv-scanner_darwin_arm64",
      expected: process.env.CI_LOCAL_OSV_SHA ?? "",
    };
  }
  if (process.platform === "darwin" && process.arch === "x64") {
    return {
      asset: "osv-scanner_darwin_amd64",
      expected: process.env.CI_LOCAL_OSV_SHA ?? "",
    };
  }
  throw new Error(
    `ci:local — plateforme non supportée pour osv-scanner (${process.platform}/${process.arch})`,
  );
}

/** @param {string} url @param {string} dest */
function curl(url, dest) {
  const r = spawnSync("curl", ["-fsSL", "-o", dest, url], {
    stdio: "inherit",
  });
  if (r.status !== 0) throw new Error(`curl failed: ${url}`);
}

/**
 * @param {string} file
 * @param {string} expected empty → resolve from upstream checksums (darwin)
 * @param {"gitleaks" | "osv"} kind
 * @param {string} assetName
 */
function assertSha256(file, expected, kind, assetName) {
  let want = expected;
  if (!want) {
    if (kind === "gitleaks") {
      const sums = join(dirname(file), "gitleaks_checksums.txt");
      curl(
        `https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VER}/gitleaks_${GITLEAKS_VER}_checksums.txt`,
        sums,
      );
      const line = readFileSync(sums, "utf8")
        .split("\n")
        .find((l) => l.includes(assetName));
      if (!line) throw new Error(`gitleaks checksum missing for ${assetName}`);
      want = line.trim().split(/\s+/)[0];
    } else {
      const sums = join(dirname(file), "osv_SHA256SUMS");
      curl(
        `https://github.com/google/osv-scanner/releases/download/${OSV_VER}/osv-scanner_SHA256SUMS`,
        sums,
      );
      const line = readFileSync(sums, "utf8")
        .split("\n")
        .find((l) => l.trim().endsWith(assetName));
      if (!line) throw new Error(`osv checksum missing for ${assetName}`);
      want = line.trim().split(/\s+/)[0];
    }
  }
  const r = spawnSync(
    process.platform === "darwin" ? "shasum" : "sha256sum",
    process.platform === "darwin" ? ["-a", "256", file] : [file],
    { encoding: "utf8" },
  );
  const actual = (r.stdout || "").trim().split(/\s+/)[0];
  if (actual !== want) {
    throw new Error(
      `checksum mismatch for ${file}: got ${actual}, want ${want}`,
    );
  }
}
