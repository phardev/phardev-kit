#!/usr/bin/env node
/**
 * Automerge 🟢 sans fonction native GitHub (`--auto`).
 *
 * Sur plan gratuit (pas de rulesets) : après CI verte (workflow_run),
 * vérifie via l'API que TOUS les checks requis sont verts sur le head SHA
 * (app GitHub Actions 15368 + workflow kit attendu), que la PR est 🟢
 * éligible et à jour, puis `gh pr merge --squash --match-head-commit <sha>`.
 * Si la tête a bougé entre vérif et merge → pas de merge, sortie 0.
 *
 * Env : RISK_REPO, RISK_PR, GH_TOKEN, PR_ACTION, EVENT_NAME, CI_CONCLUSION
 */
import { spawnSync } from "node:child_process";
import {
  CAPTURES_DIFF_LABEL,
  computeRisk,
} from "./risk.mjs";
import {
  shouldAttemptSquashMerge,
  shouldSquashMergeNow,
} from "./governance-policy.mjs";
import {
  GITHUB_ACTIONS_INTEGRATION_ID,
  REQUIRED_CHECKS,
} from "./github-repo-bootstrap.mjs";
import { fetchPrPayload, visualCheckFailed } from "./risk-from-api.mjs";

/** @param {string[]} args */
function gh(args) {
  return spawnSync("gh", args, { encoding: "utf8" });
}

/**
 * @param {string[]} args
 * @returns {unknown}
 */
function ghApiJson(args) {
  const r = spawnSync("gh", ["api", ...args], { encoding: "utf8" });
  if (r.status !== 0) {
    throw new Error(r.stderr || r.stdout || `gh api failed: ${args.join(" ")}`);
  }
  return r.stdout ? JSON.parse(r.stdout) : null;
}

/**
 * @param {string} repo
 * @param {number} pr
 * @param {string} headSha — SHA vérifié (TOCTOU)
 */
export function squashMergeNow(repo, pr, headSha) {
  return gh([
    "pr",
    "merge",
    String(pr),
    "--repo",
    repo,
    "--squash",
    "--match-head-commit",
    headSha,
  ]);
}

/**
 * @param {string | null | undefined} htmlUrl
 * @returns {string | null}
 */
export function extractActionsRunId(htmlUrl) {
  const m = String(htmlUrl || "").match(/\/actions\/runs\/(\d+)/);
  return m ? m[1] : null;
}

/**
 * Normalise check-runs REST / rollup enrichi.
 *
 * @param {unknown} rollupOrRuns
 * @param {Record<string, string | null>} [workflowPathByRunId]
 * @returns {import("./governance-policy.mjs").StatusCheck[]}
 */
export function normalizeCheckRollup(rollupOrRuns, workflowPathByRunId = {}) {
  if (!Array.isArray(rollupOrRuns)) return [];
  return rollupOrRuns.map((c) => {
    const row = /** @type {Record<string, unknown>} */ (c || {});
    const app = /** @type {Record<string, unknown> | null} */ (row.app ?? null);
    const appIdRaw = app?.id ?? row.appId ?? null;
    const appId =
      typeof appIdRaw === "number"
        ? appIdRaw
        : typeof appIdRaw === "string" && /^\d+$/.test(appIdRaw)
          ? Number(appIdRaw)
          : null;
    const runId = extractActionsRunId(
      typeof row.html_url === "string"
        ? row.html_url
        : typeof row.detailsUrl === "string"
          ? row.detailsUrl
          : null,
    );
    const fromMap = runId ? workflowPathByRunId[runId] : undefined;
    const workflowPath =
      fromMap !== undefined
        ? fromMap
        : typeof row.workflowPath === "string"
          ? row.workflowPath
          : null;
    const statusRaw = typeof row.status === "string" ? row.status : "";
    const conclusionRaw = row.conclusion;
    return {
      name: typeof row.name === "string" ? row.name : undefined,
      status: statusRaw ? statusRaw.toUpperCase() : undefined,
      conclusion:
        conclusionRaw === null || conclusionRaw === undefined
          ? null
          : String(conclusionRaw).toLowerCase(),
      appId,
      workflowPath,
    };
  });
}

/**
 * Charge les check-runs du commit + chemin workflow Actions (base).
 *
 * @param {string} repo
 * @param {string} headSha
 * @param {(args: string[]) => unknown} [api]
 */
export function fetchEnrichedCommitChecks(repo, headSha, api = ghApiJson) {
  /** @type {unknown[]} */
  const runs = [];
  let page = 1;
  for (;;) {
    const data = /** @type {{ check_runs?: unknown[] }} */ (
      api([
        `repos/${repo}/commits/${headSha}/check-runs?per_page=100&page=${page}`,
      ])
    );
    const chunk = data?.check_runs ?? [];
    if (!Array.isArray(chunk) || chunk.length === 0) break;
    runs.push(...chunk);
    if (chunk.length < 100) break;
    page += 1;
  }

  /** @type {Record<string, string | null>} */
  const workflowPathByRunId = {};
  for (const raw of runs) {
    const row = /** @type {Record<string, unknown>} */ (raw || {});
    const runId = extractActionsRunId(
      typeof row.html_url === "string" ? row.html_url : null,
    );
    if (!runId || runId in workflowPathByRunId) continue;
    try {
      const run = /** @type {{ path?: string }} */ (
        api([`repos/${repo}/actions/runs/${runId}`])
      );
      workflowPathByRunId[runId] =
        typeof run?.path === "string" ? run.path : null;
    } catch {
      workflowPathByRunId[runId] = null;
    }
  }

  return normalizeCheckRollup(runs, workflowPathByRunId);
}

function main() {
  const repo = process.env.RISK_REPO;
  const pr = Number(process.env.RISK_PR);
  const eventName = process.env.EVENT_NAME || "";
  const ciConclusion = process.env.CI_CONCLUSION || "";
  if (!repo || !pr) {
    console.error("automerge — RISK_REPO / RISK_PR requis");
    process.exit(1);
  }

  if (eventName !== "workflow_run") {
    console.log(
      `automerge — event ${eventName || "(vide)"} : pas de merge (attente workflow_run CI)`,
    );
    process.exit(0);
  }

  const payload = fetchPrPayload(repo, pr);
  const verifiedSha = payload.headSha;
  const capturesDiff =
    payload.labels.includes(CAPTURES_DIFF_LABEL) ||
    visualCheckFailed(repo, verifiedSha);
  const result = computeRisk({
    files: payload.files,
    prBody: payload.body,
    capturesDiff,
  });

  const view = gh([
    "pr",
    "view",
    String(pr),
    "--repo",
    repo,
    "--json",
    "mergeStateStatus,state,headRefOid",
  ]);
  if (view.status !== 0) {
    console.error(view.stderr || view.stdout);
    process.exit(1);
  }
  const meta = JSON.parse(view.stdout);
  const checks = fetchEnrichedCommitChecks(repo, verifiedSha);

  const decision = shouldSquashMergeNow({
    risk: result,
    checks,
    requiredChecks: REQUIRED_CHECKS,
    mergeStateStatus: meta.mergeStateStatus,
    prState: meta.state,
    eventName,
    ciConclusion,
  });

  if (!decision.merge) {
    console.log(`automerge — pas de merge (${decision.reason})`);
    process.exit(0);
  }

  // Relecture tête juste avant merge (TOCTOU).
  const fresh = fetchPrPayload(repo, pr);
  const headGate = shouldAttemptSquashMerge(verifiedSha, fresh.headSha);
  if (!headGate.ok) {
    console.log(
      `automerge — pas de merge (${headGate.reason} : vérifié ${verifiedSha}, tête ${fresh.headSha}). Sortie 0.`,
    );
    process.exit(0);
  }

  const merge = squashMergeNow(repo, pr, verifiedSha);
  console.log(merge.stdout || "");
  if (merge.stderr) console.error(merge.stderr);
  if (merge.status !== 0) {
    const err = `${merge.stderr || ""} ${merge.stdout || ""}`.toLowerCase();
    if (err.includes("match-head-commit") || err.includes("head")) {
      console.log(
        `automerge — tête divergée au merge (--match-head-commit ${verifiedSha}). Pas de merge. Sortie 0.`,
      );
    } else {
      console.log(
        "automerge — squash impossible pour l'instant (droits / conflit). Sortie 0.",
      );
    }
  } else {
    console.log(
      `automerge — squash effectué (sha ${verifiedSha}, app ${GITHUB_ACTIONS_INTEGRATION_ID})`,
    );
  }
}

if (process.argv[1]?.endsWith("automerge.mjs")) {
  try {
    main();
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
