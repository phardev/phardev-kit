/**
 * Décisions pures de gouvernance PR (Lot 7) — testables sans réseau.
 *
 * Automerge Free : pas de `gh pr merge --auto` (rulesets absents) —
 * squash immédiat seulement si tous les checks requis sont verts
 * et issus de GitHub Actions + du bon workflow kit (base).
 */

import { GITHUB_ACTIONS_INTEGRATION_ID } from "./github-repo-bootstrap.mjs";

/** Workflow CI de référence (jobs quality, visual, …). */
export const CI_WORKFLOW_PATH = ".github/workflows/ci.yml";

/** Workflow gouvernance (jobs risk, revue-ok, automerge). */
export const GOVERNANCE_WORKFLOW_PATH = ".github/workflows/governance.yml";

/**
 * Sur synchronize : toujours retirer le label revue-ok (relecture à refaire).
 * @param {string} action — github.event.action
 */
export function shouldClearRevueOkOnSynchronize(action) {
  return action === "synchronize";
}

/**
 * Sur synchronize : ancien désarmement `--auto` (plus utilisé sur Free).
 * Conservé pour tests / compat ; l'automerge actuel ne s'appuie plus dessus.
 * @param {string} action
 */
export function shouldDisableAutomergeOnSynchronize(action) {
  return action === "synchronize";
}

/**
 * La PR est-elle 🟢 éligible à l'automerge (risque) ?
 * @param {{ allowAutomerge: boolean, level: string }} risk
 * @param {{ previouslyGreen?: boolean }} [ctx]
 */
export function shouldArmAutomerge(risk, ctx = {}) {
  void ctx;
  if (!risk.allowAutomerge || risk.level !== "green") return false;
  return true;
}

/**
 * @typedef {{
 *   name?: string,
 *   status?: string,
 *   conclusion?: string | null,
 *   appId?: number | null,
 *   workflowPath?: string | null,
 * }} StatusCheck
 */

/**
 * Chemin de workflow attendu pour un check requis (lu depuis la base au runtime).
 * @param {string} checkName
 */
export function expectedWorkflowPathForCheck(checkName) {
  if (checkName === "risk" || checkName === "revue-ok") {
    return GOVERNANCE_WORKFLOW_PATH;
  }
  return CI_WORKFLOW_PATH;
}

/**
 * Un check ne compte que s'il vient de GitHub Actions (15368)
 * et du workflow kit attendu pour ce nom.
 *
 * @param {StatusCheck} check
 * @param {string} [checkName]
 * @param {{ githubActionsAppId?: number }} [opts]
 */
export function isTrustedKitCheck(check, checkName, opts = {}) {
  const appId = opts.githubActionsAppId ?? GITHUB_ACTIONS_INTEGRATION_ID;
  const name = checkName || check.name || "";
  if (check.appId !== appId) return false;
  if (check.workflowPath !== expectedWorkflowPathForCheck(name)) return false;
  return true;
}

/**
 * Tous les checks requis doivent être COMPLETED + success, issus de
 * GitHub Actions + du bon workflow. Homonymes d'une autre app / autre
 * workflow → ignorés → « missing ».
 *
 * @param {StatusCheck[]} checks — rollup ou check-runs enrichis
 * @param {string[]} required
 * @param {{ githubActionsAppId?: number }} [opts]
 * @returns {{ ok: boolean, reason: string | null }}
 */
export function evaluateRequiredChecks(checks, required, opts = {}) {
  const byName = new Map();
  for (const c of checks) {
    if (!c?.name) continue;
    if (!isTrustedKitCheck(c, c.name, opts)) continue;
    byName.set(c.name, c);
  }
  for (const name of required) {
    const c = byName.get(name);
    if (!c) {
      return { ok: false, reason: `missing:${name}` };
    }
    if (c.status !== "COMPLETED") {
      return { ok: false, reason: `pending:${name}` };
    }
    if (c.conclusion !== "success") {
      return { ok: false, reason: `failed:${name}` };
    }
  }
  return { ok: true, reason: null };
}

/**
 * TOCTOU : le SHA vérifié doit encore être la tête de la PR.
 * @param {string | null | undefined} verifiedSha
 * @param {string | null | undefined} currentHeadSha
 * @returns {{ ok: boolean, reason: string | null }}
 */
export function shouldAttemptSquashMerge(verifiedSha, currentHeadSha) {
  if (!verifiedSha || !currentHeadSha) {
    return { ok: false, reason: "missing-sha" };
  }
  if (verifiedSha !== currentHeadSha) {
    return { ok: false, reason: "head-moved" };
  }
  return { ok: true, reason: null };
}

/**
 * Branche à jour avec sa base (pas BEHIND / DIRTY / BLOCKED pour conflit).
 * CLEAN = à jour et mergeable. UNSTABLE sans ruleset peut encore être OK
 * côté GitHub — on s'appuie sur evaluateRequiredChecks pour le vert.
 *
 * @param {string | null | undefined} mergeStateStatus
 */
export function isPrUpToDateWithBase(mergeStateStatus) {
  const s = String(mergeStateStatus || "").toUpperCase();
  // BEHIND = pas à jour ; DIRTY = conflits ; DRAFT = pas mergeable.
  // UNSTABLE / BLOCKED / UNKNOWN : sans ruleset Free, on s'en remet aux checks API.
  return s !== "BEHIND" && s !== "DIRTY" && s !== "DRAFT";
}

/**
 * Décision de squash merge immédiat (sans `--auto` GitHub).
 *
 * @param {{
 *   risk: { allowAutomerge: boolean, level: string },
 *   checks: StatusCheck[],
 *   requiredChecks: string[],
 *   mergeStateStatus?: string | null,
 *   prState?: string | null,
 *   eventName?: string,
 *   ciConclusion?: string | null,
 * }} input
 * @returns {{ merge: boolean, reason: string }}
 */
export function shouldSquashMergeNow(input) {
  const eventName = input.eventName || "";
  const ciConclusion = input.ciConclusion ?? "";

  if (eventName === "workflow_run" && ciConclusion && ciConclusion !== "success") {
    return { merge: false, reason: `ci:${ciConclusion}` };
  }

  if (String(input.prState || "OPEN").toUpperCase() !== "OPEN") {
    return { merge: false, reason: `pr:${input.prState || "unknown"}` };
  }

  if (!shouldArmAutomerge(input.risk)) {
    return { merge: false, reason: "not-green-eligible" };
  }

  if (!isPrUpToDateWithBase(input.mergeStateStatus)) {
    return {
      merge: false,
      reason: `behind-or-dirty:${input.mergeStateStatus || "unknown"}`,
    };
  }

  const checks = evaluateRequiredChecks(
    input.checks,
    input.requiredChecks,
  );
  if (!checks.ok) {
    return { merge: false, reason: checks.reason || "checks-not-green" };
  }

  return { merge: true, reason: "ok" };
}

/**
 * Scénario testé : était 🟢 éligible, nouveau calcul 🔴 → ne plus merger.
 * @param {{ allowAutomerge: boolean, level: string }} previous
 * @param {{ allowAutomerge: boolean, level: string }} next
 */
export function automergeDecisionAfterRecalc(previous, next) {
  const disarm =
    Boolean(previous.allowAutomerge && previous.level === "green") &&
    !(next.allowAutomerge && next.level === "green");
  const arm = shouldArmAutomerge(next);
  return {
    disableAuto: disarm || shouldDisableAutomergeOnSynchronize("synchronize"),
    armAuto: arm,
  };
}

/**
 * revue-ok est requis si 🔴 OU captures-diff (quel que soit le niveau).
 * @param {{ requireRevueOk: boolean, capturesDiff?: boolean }} risk
 * @param {boolean} capturesDiff
 */
export function isRevueOkRequired(risk, capturesDiff = false) {
  return Boolean(risk.requireRevueOk || capturesDiff);
}

/**
 * Absence de PNG de référence pour les écrans @visual = différence (pas succès).
 * @param {boolean} hasBaselinePng
 */
export function missingBaselinesCountAsCapturesDiff(hasBaselinePng) {
  return !hasBaselinePng;
}
