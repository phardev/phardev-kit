#!/usr/bin/env node
/**
 * Configure un repo projet GitHub (Lot 7 — E). À lancer par Victor.
 *
 * Usage:
 *   node .kit/scripts/ci/github-repo-bootstrap.mjs owner/repo
 *
 * - Branche par défaut : **dev** (workflow_run / pull_request_target lisent
 *   les workflows de la branche par défaut / de base — voir docs/ci/bootstrap.md)
 * - Rulesets main + dev : PR obligatoire, checks requis (intégration GitHub Actions),
 *   pas de force push
 * - Labels risque + revue-ok + captures-diff
 * - Environnement prod avec reviewers issus de REVUE_OK_LOGINS (échec sinon)
 *
 * Env : GH_TOKEN (ou gh auth), REVUE_OK_LOGINS (optionnel, défaut Piamias-Victor)
 */
import { spawnSync } from "node:child_process";

/** GitHub Actions App — https://github.com/apps/github-actions */
export const GITHUB_ACTIONS_INTEGRATION_ID = 15368;

const REQUIRED_CHECKS = [
  "quality",
  "integration",
  "e2e-smoke",
  "visual",
  "security",
  "kit-guards",
  "budgets-size",
  "pagination-lint",
  "guardrails",
  "risk",
  "revue-ok",
];

const LABELS = [
  { name: "risque-🟢", color: "0E8A16", description: "Risque faible — automerge possible" },
  { name: "risque-🟡", color: "FBCA04", description: "Risque normal — pr-review" },
  { name: "risque-🔴", color: "D93F0B", description: "Risque sensible — revue-ok requis" },
  { name: "revue-ok", color: "5319E7", description: "Relecture Victor (option B)" },
  { name: "captures-diff", color: "B60205", description: "Diff / absence de captures de référence" },
  { name: "dependencies", color: "0366D6", description: "Renovate / deps" },
  { name: "kit-update", color: "1D76DB", description: "PR copier update" },
];

/** @param {string[]} args @param {string} [input] */
function gh(args, input) {
  const r = spawnSync("gh", args, { encoding: "utf8", input });
  if (r.status !== 0) {
    throw new Error(r.stderr || r.stdout || `gh failed: ${args.join(" ")}`);
  }
  return r.stdout;
}

/**
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {string[]}
 */
export function parseRevueOkLogins(env = process.env) {
  const raw = env.REVUE_OK_LOGINS || "Piamias-Victor";
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * @param {string[]} logins
 * @param {(args: string[]) => string} [ghFn]
 * @returns {{ type: "User", id: number }[]}
 */
export function resolveProdReviewers(logins, ghFn = gh) {
  /** @type {{ type: "User", id: number }[]} */
  const reviewers = [];
  /** @type {string[]} */
  const unresolved = [];
  for (const login of logins) {
    try {
      const user = JSON.parse(ghFn(["api", `users/${login}`]));
      if (typeof user?.id !== "number") {
        unresolved.push(login);
        continue;
      }
      reviewers.push({ type: "User", id: user.id });
    } catch {
      unresolved.push(login);
    }
  }
  if (reviewers.length === 0) {
    const listed = logins.length > 0 ? logins.join(", ") : "(liste vide)";
    const hint =
      unresolved.length > 0
        ? ` Logins non résolus : ${unresolved.join(", ")}.`
        : "";
    throw new Error(
      `environnement prod : aucun reviewer résolu depuis REVUE_OK_LOGINS (${listed}).${hint} Refuse de créer prod sans approbateur.`,
    );
  }
  return reviewers;
}

/**
 * @param {{ type: "User", id: number }[]} reviewers
 */
export function buildProdEnvPayload(reviewers) {
  if (reviewers.length === 0) {
    throw new Error(
      "environnement prod : reviewers vides — refuse de créer prod sans approbateur.",
    );
  }
  return {
    wait_timer: 0,
    prevent_self_review: false,
    reviewers,
    deployment_branch_policy: null,
  };
}

/**
 * @param {string} branch
 * @param {string[]} checks
 * @param {number} [integrationId]
 */
export function buildRulesetPayload(
  branch,
  checks,
  integrationId = GITHUB_ACTIONS_INTEGRATION_ID,
) {
  return {
    name: `phardev-protect-${branch}`,
    target: "branch",
    enforcement: "active",
    conditions: {
      ref_name: { include: [`refs/heads/${branch}`], exclude: [] },
    },
    rules: [
      { type: "deletion" },
      { type: "non_fast_forward" },
      {
        type: "pull_request",
        parameters: {
          required_approving_review_count: 0,
          dismiss_stale_reviews_on_push: true,
          require_code_owner_review: false,
          require_last_push_approval: false,
          required_review_thread_resolution: false,
        },
      },
      {
        type: "required_status_checks",
        parameters: {
          strict_required_status_checks_policy: true,
          do_not_enforce_on_create: false,
          required_status_checks: checks.map((context) => ({
            context,
            integration_id: integrationId,
          })),
        },
      },
    ],
    bypass_actors: [],
  };
}

function ensureLabels(repo) {
  for (const l of LABELS) {
    try {
      gh(
        ["api", "-X", "POST", `repos/${repo}/labels`, "--input", "-"],
        JSON.stringify(l),
      );
      console.log(`label créé : ${l.name}`);
    } catch {
      gh(
        [
          "api",
          "-X",
          "PATCH",
          `repos/${repo}/labels/${encodeURIComponent(l.name)}`,
          "--input",
          "-",
        ],
        JSON.stringify({ color: l.color, description: l.description }),
      );
      console.log(`label à jour : ${l.name}`);
    }
  }
}

function ensureDefaultBranchDev(repo) {
  gh(
    ["api", "-X", "PATCH", `repos/${repo}`, "--input", "-"],
    JSON.stringify({ default_branch: "dev" }),
  );
  console.log("branche par défaut → dev");
}

function ensureRuleset(repo, branch) {
  const payload = buildRulesetPayload(branch, REQUIRED_CHECKS);
  const existing = JSON.parse(gh(["api", `repos/${repo}/rulesets`]) || "[]");
  const found = existing.find(
    (/** @type {{ name: string }} */ r) => r.name === payload.name,
  );
  if (found) {
    gh(
      ["api", "-X", "PUT", `repos/${repo}/rulesets/${found.id}`, "--input", "-"],
      JSON.stringify(payload),
    );
    console.log(`ruleset à jour : ${payload.name}`);
  } else {
    gh(
      ["api", "-X", "POST", `repos/${repo}/rulesets`, "--input", "-"],
      JSON.stringify(payload),
    );
    console.log(`ruleset créé : ${payload.name}`);
  }
}

function ensureProdEnv(repo) {
  const logins = parseRevueOkLogins();
  const reviewers = resolveProdReviewers(logins);
  const payload = buildProdEnvPayload(reviewers);
  gh(
    ["api", "-X", "PUT", `repos/${repo}/environments/prod`, "--input", "-"],
    JSON.stringify(payload),
  );
  console.log(
    `environnement prod créé/à jour (reviewers : ${logins.join(", ")})`,
  );
}

function main() {
  const repo = process.argv[2];
  if (!repo || !repo.includes("/")) {
    console.error("Usage: node .kit/scripts/ci/github-repo-bootstrap.mjs owner/repo");
    process.exit(1);
  }
  console.log(`Bootstrap GitHub — ${repo}`);
  console.log(`Checks requis : ${REQUIRED_CHECKS.join(", ")}`);
  console.log(
    `integration_id checks : ${GITHUB_ACTIONS_INTEGRATION_ID} (GitHub Actions)`,
  );
  ensureDefaultBranchDev(repo);
  ensureLabels(repo);
  ensureRuleset(repo, "dev");
  ensureRuleset(repo, "main");
  ensureProdEnv(repo);
  console.log("OK — voir docs/ci/bootstrap.md");
}

export { REQUIRED_CHECKS, LABELS };

if (process.argv[1]?.endsWith("github-repo-bootstrap.mjs")) {
  try {
    main();
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
