#!/usr/bin/env node
/**
 * Governance (pull_request_target) : calcule le risque via l'API GitHub.
 * Exécuté UNIQUEMENT depuis le checkout de la branche de base — jamais le HEAD PR.
 *
 * Env : RISK_REPO, RISK_PR, RISK_CAPTURES_DIFF, RISK_APPLY, GITHUB_OUTPUT
 */
import { appendFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import {
  CAPTURES_DIFF_LABEL,
  RISK_LABELS,
  computeRisk,
  formatRiskComment,
} from "./risk.mjs";

/** @param {string[]} args @param {string} [input] */
function ghJson(args, input) {
  const r = spawnSync("gh", ["api", ...args], {
    encoding: "utf8",
    input,
  });
  if (r.status !== 0) {
    throw new Error(r.stderr || r.stdout || `gh api failed: ${args.join(" ")}`);
  }
  return r.stdout ? JSON.parse(r.stdout) : null;
}

/**
 * @param {string} repo
 * @param {number} pr
 */
export function fetchPrPayload(repo, pr) {
  const meta = ghJson([`repos/${repo}/pulls/${pr}`]);
  /** @type {{ path: string, patch: string, status: string }[]} */
  const files = [];
  let page = 1;
  for (;;) {
    const chunk = ghJson([
      `repos/${repo}/pulls/${pr}/files?per_page=100&page=${page}`,
    ]);
    if (!Array.isArray(chunk) || chunk.length === 0) break;
    for (const f of chunk) {
      files.push({
        path: f.filename,
        patch: f.patch ?? "",
        status: f.status,
      });
    }
    if (chunk.length < 100) break;
    page += 1;
  }
  return {
    body: meta.body ?? "",
    labels: (meta.labels ?? []).map((/** @type {{ name: string }} */ l) => l.name),
    headSha: meta.head.sha,
    files,
  };
}

/**
 * Lit le check « visual » via l'API (governance ne checkout pas la PR).
 * @param {string} repo
 * @param {string} headSha
 */
export function visualCheckFailed(repo, headSha) {
  if (!headSha) return false;
  try {
    const data = ghJson([
      `repos/${repo}/commits/${headSha}/check-runs?per_page=100`,
    ]);
    const runs = data?.check_runs ?? [];
    return runs.some(
      (/** @type {{ name?: string, conclusion?: string|null, status?: string }} */ r) =>
        r.name === "visual" &&
        r.status === "completed" &&
        r.conclusion === "failure",
    );
  } catch {
    return false;
  }
}

function main() {
  const repo = process.env.RISK_REPO;
  const pr = Number(process.env.RISK_PR);
  if (!repo || !Number.isInteger(pr) || pr < 1) {
    console.error("risk-from-api — RISK_REPO et RISK_PR requis");
    process.exit(1);
  }

  const payload = fetchPrPayload(repo, pr);
  const capturesDiff =
    process.env.RISK_CAPTURES_DIFF === "1" ||
    payload.labels.includes(CAPTURES_DIFF_LABEL) ||
    visualCheckFailed(repo, payload.headSha);
  const result = computeRisk({
    files: payload.files,
    prBody: payload.body,
    capturesDiff,
  });

  console.log(JSON.stringify({ ...result, headSha: payload.headSha }, null, 2));
  console.log(formatRiskComment(result));

  if (process.env.RISK_APPLY === "1") {
    for (const name of Object.values(RISK_LABELS)) {
      if (payload.labels.includes(name) && name !== result.label) {
        spawnSync(
          "gh",
          [
            "api",
            "-X",
            "DELETE",
            `repos/${repo}/issues/${pr}/labels/${encodeURIComponent(name)}`,
          ],
          { encoding: "utf8" },
        );
      }
    }
    ghJson([`repos/${repo}/issues/${pr}/labels`, "-X", "POST", "--input", "-"], JSON.stringify({ labels: [result.label] }));

    const marker = "<!-- phardev-risk-comment -->";
    const body = `${marker}\n${formatRiskComment(result)}`;
    const comments = ghJson([
      `repos/${repo}/issues/${pr}/comments?per_page=100`,
    ]);
    const existing = (comments ?? []).find((/** @type {{ body?: string }} */ c) =>
      String(c.body ?? "").includes(marker),
    );
    if (existing) {
      ghJson(
        [
          `-X`,
          `PATCH`,
          `repos/${repo}/issues/comments/${existing.id}`,
          "--input",
          "-",
        ],
        JSON.stringify({ body }),
      );
    } else {
      ghJson(
        [`repos/${repo}/issues/${pr}/comments`, "-X", "POST", "--input", "-"],
        JSON.stringify({ body }),
      );
    }
  }

  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      [
        `level=${result.level}`,
        `require_revue_ok=${result.requireRevueOk}`,
        `allow_automerge=${result.allowAutomerge}`,
        `label=${result.label}`,
        "",
      ].join("\n"),
    );
  }
}

if (process.argv[1]?.endsWith("risk-from-api.mjs")) {
  try {
    main();
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
