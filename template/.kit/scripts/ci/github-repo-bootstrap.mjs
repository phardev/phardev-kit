#!/usr/bin/env node
/**
 * Configure un repo projet GitHub (Lot 7 — E). À lancer par Victor.
 *
 * Usage:
 *   node .kit/scripts/ci/github-repo-bootstrap.mjs owner/repo
 *
 * - Branche par défaut : **dev** (workflow_run / pull_request_target lisent
 *   les workflows de la branche par défaut / de base — voir docs/ci/bootstrap.md)
 * - Labels risque + revue-ok + captures-diff
 * - Sur plan Team+ (privé) : rulesets main + dev + environnement prod protégé
 * - Sur plan gratuit (privé) : pas de rulesets ni d'environnement protégé ;
 *   la liste des checks requis est affichée pour le jour où le plan change
 *
 * Env : GH_TOKEN (ou gh auth), REVUE_OK_LOGINS (optionnel, défaut Piamias-Victor)
 */
import { spawnSync } from "node:child_process";

/** GitHub Actions App — https://github.com/apps/github-actions */
export const GITHUB_ACTIONS_INTEGRATION_ID = 15368;

/** Plans org GitHub qui autorisent rulesets / env protégés sur repos privés. */
const TEAM_OR_HIGHER = new Set(["team", "business", "enterprise"]);

/**
 * Checks requis (ruleset Team+, et vérification API automerge sur Free).
 * Conservée même si le plan actuel ne peut pas verrouiller.
 */
export const REQUIRED_CHECKS = [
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
 * Garde release / revue-ok : l'acteur est-il dans REVUE_OK_LOGINS ?
 * @param {string} actor
 * @param {NodeJS.ProcessEnv} [env]
 */
export function isLoginAllowed(actor, env = process.env) {
  if (!actor) return false;
  return parseRevueOkLogins(env).includes(actor);
}

/**
 * Garde release : `github.actor` ET `github.triggering_actor` doivent être autorisés.
 * (re-run : actor = initiateur d'origine, triggering_actor = qui a relancé)
 * @param {string} actor
 * @param {string} triggeringActor
 * @param {NodeJS.ProcessEnv} [env]
 */
export function areReleaseActorsAllowed(actor, triggeringActor, env = process.env) {
  return isLoginAllowed(actor, env) && isLoginAllowed(triggeringActor, env);
}

/**
 * @param {string | null | undefined} planName — ex. free, team, enterprise
 * @param {"public" | "private" | string} [visibility]
 * @returns {{
 *   plan: string,
 *   applyRulesets: boolean,
 *   applyProtectedEnvironments: boolean,
 *   reasonSkipped: string | null,
 * }}
 */
export function featuresForGithubPlan(planName, visibility = "private") {
  const plan = String(planName || "free").toLowerCase();
  const isPublic = visibility === "public";
  const teamPlus = TEAM_OR_HIGHER.has(plan);
  // Rulesets privés / env protégés : Team+. Public Free : rulesets OK, env protégés non.
  const applyRulesets = isPublic || teamPlus;
  const applyProtectedEnvironments = teamPlus;
  let reasonSkipped = null;
  if (!applyRulesets || !applyProtectedEnvironments) {
    const parts = [];
    if (!applyRulesets) {
      parts.push(
        "rulesets (repos privés : plan GitHub Team ou supérieur requis)",
      );
    }
    if (!applyProtectedEnvironments) {
      parts.push(
        "environnement protégé prod (reviewers requis : plan Team ou supérieur)",
      );
    }
    reasonSkipped = `plan « ${plan} » / visibilité « ${visibility} » — non appliqué : ${parts.join(" ; ")}`;
  }
  return {
    plan,
    applyRulesets,
    applyProtectedEnvironments,
    reasonSkipped,
  };
}

/**
 * Message d'erreur GitHub = limitation de plan (pas un bug du script).
 * @param {unknown} err
 */
export function isGithubPlanLimitationError(err) {
  const msg = String(err instanceof Error ? err.message : err).toLowerCase();
  return (
    msg.includes("upgrade to github team") ||
    msg.includes("upgrade this account") ||
    msg.includes("only available") ||
    (msg.includes("ruleset") && msg.includes("403")) ||
    msg.includes("enterprise cloud") ||
    msg.includes("not available on your plan")
  );
}

/**
 * Fail-closed : erreur API ou plan manquant → throw (jamais de repli « free »).
 * @param {string} owner
 * @param {(args: string[]) => string} [ghFn]
 * @returns {string} plan name normalisé
 */
export function detectOrgPlan(owner, ghFn = gh) {
  let raw;
  try {
    raw = ghFn(["api", `orgs/${owner}`]);
  } catch (err) {
    throw new Error(
      `bootstrap — impossible de lire le plan org « ${owner} » : ${err instanceof Error ? err.message : err}. Refuse le soft-skip (fail-closed).`,
    );
  }
  let org;
  try {
    org = JSON.parse(raw);
  } catch {
    throw new Error(
      `bootstrap — réponse org « ${owner} » non JSON. Refuse le soft-skip (fail-closed).`,
    );
  }
  const plan = org?.plan?.name;
  if (!plan || typeof plan !== "string") {
    throw new Error(
      `bootstrap — plan org « ${owner} » manquant ou inattendu dans la réponse API. Refuse le soft-skip (fail-closed).`,
    );
  }
  return plan.toLowerCase();
}

/**
 * Fail-closed sur l'API repo (visibilité) et le plan org.
 * @param {string} repo — owner/name
 * @param {(args: string[]) => string} [ghFn]
 * @returns {{ visibility: string, plan: string, features: ReturnType<typeof featuresForGithubPlan> }}
 */
export function detectRepoGithubCapabilities(repo, ghFn = gh) {
  const [owner] = repo.split("/");
  let meta;
  try {
    meta = JSON.parse(ghFn(["api", `repos/${repo}`]));
  } catch (err) {
    throw new Error(
      `bootstrap — impossible de lire le repo « ${repo} » : ${err instanceof Error ? err.message : err}. Refuse le soft-skip (fail-closed).`,
    );
  }
  if (typeof meta?.private !== "boolean") {
    throw new Error(
      `bootstrap — visibilité du repo « ${repo} » absente ou inattendue. Refuse le soft-skip (fail-closed).`,
    );
  }
  const visibility = meta.private ? "private" : "public";
  const plan = detectOrgPlan(owner, ghFn);
  return {
    visibility,
    plan,
    features: featuresForGithubPlan(plan, visibility),
  };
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

/**
 * @param {string} repo
 * @param {ReturnType<typeof featuresForGithubPlan>} features
 */
function applyLocksOrSkip(repo, features) {
  if (features.applyRulesets) {
    try {
      ensureRuleset(repo, "dev");
      ensureRuleset(repo, "main");
    } catch (err) {
      if (isGithubPlanLimitationError(err)) {
        console.log(
          `SKIP rulesets — limitation de plan GitHub : ${err instanceof Error ? err.message : err}`,
        );
        console.log(
          `Checks requis (conservés pour un futur plan Team+) : ${REQUIRED_CHECKS.join(", ")}`,
        );
      } else {
        throw err;
      }
    }
  } else {
    console.log(`SKIP rulesets — ${features.reasonSkipped}`);
    console.log(
      `Checks requis (conservés pour un futur plan Team+) : ${REQUIRED_CHECKS.join(", ")}`,
    );
  }

  if (features.applyProtectedEnvironments) {
    try {
      ensureProdEnv(repo);
    } catch (err) {
      if (isGithubPlanLimitationError(err)) {
        console.log(
          `SKIP environnement protégé prod — limitation de plan GitHub : ${err instanceof Error ? err.message : err}`,
        );
      } else {
        throw err;
      }
    }
  } else {
    console.log(`SKIP environnement protégé prod — ${features.reasonSkipped}`);
  }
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

  const { visibility, plan, features } = detectRepoGithubCapabilities(repo);
  console.log(`Plan détecté : ${plan} — visibilité : ${visibility}`);
  if (features.reasonSkipped) {
    console.log(`Verrous GitHub : ${features.reasonSkipped}`);
  } else {
    console.log("Verrous GitHub : rulesets + environnement prod protégés (plan Team+)");
  }

  ensureDefaultBranchDev(repo);
  ensureLabels(repo);
  applyLocksOrSkip(repo, features);
  console.log("OK — voir docs/ci/bootstrap.md (relançable sans risque)");
}

export { LABELS };

if (process.argv[1]?.endsWith("github-repo-bootstrap.mjs")) {
  try {
    main();
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
