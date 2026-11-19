#!/usr/bin/env node
/**
 * Automerge 🟢 sans fonction native GitHub (`--auto`).
 *
 * Sur plan gratuit (pas de rulesets) : après CI verte (workflow_run),
 * vérifie via l'API que TOUS les checks requis sont verts sur le head SHA,
 * que la PR est 🟢 éligible et à jour avec sa base, puis `gh pr merge --squash`.
 * Sinon : ne fait rien (sortie 0).
 *
 * Env : RISK_REPO, RISK_PR, GH_TOKEN, PR_ACTION, EVENT_NAME, CI_CONCLUSION
 */
import { spawnSync } from "node:child_process";
import {
  CAPTURES_DIFF_LABEL,
  computeRisk,
} from "./risk.mjs";
import {
  shouldSquashMergeNow,
} from "./governance-policy.mjs";
import { REQUIRED_CHECKS } from "./github-repo-bootstrap.mjs";
import { fetchPrPayload, visualCheckFailed } from "./risk-from-api.mjs";

/** @param {string[]} args */
function gh(args) {
  return spawnSync("gh", args, { encoding: "utf8" });
}

/**
 * @param {string} repo
 * @param {number} pr
 */
export function squashMergeNow(repo, pr) {
  return gh([
    "pr",
    "merge",
    String(pr),
    "--repo",
    repo,
    "--squash",
    "--delete-branch",
  ]);
}

/**
 * @param {unknown} rollup
 * @returns {{ name?: string, status?: string, conclusion?: string | null }[]}
 */
export function normalizeCheckRollup(rollup) {
  if (!Array.isArray(rollup)) return [];
  return rollup.map((c) => {
    const row = /** @type {Record<string, unknown>} */ (c || {});
    return {
      name: typeof row.name === "string" ? row.name : undefined,
      status: typeof row.status === "string" ? row.status : undefined,
      conclusion:
        row.conclusion === null || typeof row.conclusion === "string"
          ? /** @type {string | null} */ (row.conclusion)
          : undefined,
    };
  });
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

  // Merge effectif uniquement après CI (workflow_run). Sur events PR : no-op.
  if (eventName !== "workflow_run") {
    console.log(
      `automerge — event ${eventName || "(vide)"} : pas de merge (attente workflow_run CI)`,
    );
    process.exit(0);
  }

  const payload = fetchPrPayload(repo, pr);
  const capturesDiff =
    payload.labels.includes(CAPTURES_DIFF_LABEL) ||
    visualCheckFailed(repo, payload.headSha);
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
    "mergeStateStatus,state,statusCheckRollup",
  ]);
  if (view.status !== 0) {
    console.error(view.stderr || view.stdout);
    process.exit(1);
  }
  const meta = JSON.parse(view.stdout);
  const checks = normalizeCheckRollup(meta.statusCheckRollup);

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

  const merge = squashMergeNow(repo, pr);
  console.log(merge.stdout || "");
  if (merge.stderr) console.error(merge.stderr);
  if (merge.status !== 0) {
    console.log(
      "automerge — squash impossible pour l'instant (droits / conflit). Sortie 0.",
    );
  } else {
    console.log("automerge — squash effectué");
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
