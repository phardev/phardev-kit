#!/usr/bin/env node
/**
 * Automerge 🟢 : squash + branche à jour (GitHub --auto attend les checks).
 * Appelé depuis governance (PR events) et après CI verte (workflow_run).
 *
 * Env : RISK_REPO, RISK_PR, GH_TOKEN
 * Sortie 0 si non éligible / checks encore en cours (automerge armé).
 */
import { spawnSync } from "node:child_process";
import {
  CAPTURES_DIFF_LABEL,
  RISK_LABELS,
  computeRisk,
} from "./risk.mjs";
import { fetchPrPayload, visualCheckFailed } from "./risk-from-api.mjs";

/** @param {string[]} args */
function gh(args) {
  return spawnSync("gh", args, { encoding: "utf8" });
}

function main() {
  const repo = process.env.RISK_REPO;
  const pr = Number(process.env.RISK_PR);
  if (!repo || !pr) {
    console.error("automerge — RISK_REPO / RISK_PR requis");
    process.exit(1);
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

  if (!result.allowAutomerge || result.label !== RISK_LABELS.green) {
    console.log(
      "automerge — non éligible (pas 🟢, justification, ou captures-diff)",
    );
    process.exit(0);
  }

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
  if (meta.state !== "OPEN") {
    console.log(`automerge — PR ${meta.state}`);
    process.exit(0);
  }

  const rollup = meta.statusCheckRollup ?? [];
  const pending = rollup.filter(
    (/** @type {{ status?: string, name?: string }} */ c) =>
      c.status !== "COMPLETED" &&
      c.name !== "automerge" &&
      c.name !== "risk" &&
      c.name !== "revue-ok",
  );
  if (pending.length) {
    console.log(
      `automerge — ${pending.length} check(s) encore en cours ; armement --auto (squash, up-to-date)`,
    );
  }

  // --auto : GitHub merge quand checks verts + branche à jour ; squash only.
  const merge = gh([
    "pr",
    "merge",
    String(pr),
    "--repo",
    repo,
    "--squash",
    "--auto",
  ]);
  console.log(merge.stdout || "");
  if (merge.stderr) console.error(merge.stderr);
  if (merge.status !== 0) {
    console.log(
      "automerge — armement impossible pour l'instant (droits / conflict / ruleset). Sortie 0.",
    );
  } else {
    console.log("automerge — squash auto armé ou effectué");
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
