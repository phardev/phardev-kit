/**
 * Décisions pures de gouvernance PR (Lot 7) — testables sans réseau.
 *
 * Automerge Free : pas de `gh pr merge --auto` (rulesets absents) —
 * squash immédiat seulement si tous les checks requis sont verts.
 */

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
 * @typedef {{ name?: string, status?: string, conclusion?: string | null }} StatusCheck
 */

/**
 * Tous les checks requis doivent être COMPLETED + success.
 * Rouge / manquant / en cours → pas de merge.
 *
 * @param {StatusCheck[]} checks — rollup ou check-runs
 * @param {string[]} required
 * @returns {{ ok: boolean, reason: string | null }}
 */
export function evaluateRequiredChecks(checks, required) {
  const byName = new Map();
  for (const c of checks) {
    if (c?.name) byName.set(c.name, c);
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
