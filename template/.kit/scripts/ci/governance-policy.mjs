/**
 * Décisions pures de gouvernance PR (Lot 7) — testables sans réseau.
 */

/**
 * Sur synchronize : toujours retirer le label revue-ok (relecture à refaire).
 * @param {string} action — github.event.action
 */
export function shouldClearRevueOkOnSynchronize(action) {
  return action === "synchronize";
}

/**
 * Sur synchronize : toujours désarmer l'automerge avant recalcul.
 * @param {string} action
 */
export function shouldDisableAutomergeOnSynchronize(action) {
  return action === "synchronize";
}

/**
 * Faut-il (ré)armer l'automerge après recalcul ?
 * @param {{ allowAutomerge: boolean, level: string }} risk
 * @param {{ previouslyGreen?: boolean }} [ctx]
 */
export function shouldArmAutomerge(risk, ctx = {}) {
  if (!risk.allowAutomerge || risk.level !== "green") return false;
  return true;
}

/**
 * Scénario testé : était 🟢 éligible, nouveau calcul 🔴 → désarmer (ne pas ré-armer).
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
