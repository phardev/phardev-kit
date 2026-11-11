/**
 * Statuts de vérification du skill pre-audit (KIT-0025) — tous modes.
 * @typedef {'auto-ci' | 'revue-modele' | 'humain'} VerificationMode
 * @typedef {string} RuleStatus
 */

/**
 * @param {{
 *   mode: VerificationMode,
 *   checkExists?: boolean,
 *   checkPasses?: boolean,
 *   plannedLot?: string,
 *   externalReviewDone?: boolean,
 *   externalReviewPasses?: boolean,
 *   humanProofProvided?: boolean,
 *   humanProofPasses?: boolean,
 * }} input
 * @returns {RuleStatus}
 */
export function resolveStatus(input) {
  const { mode } = input;
  if (mode === "auto-ci") {
    if (!input.checkExists) {
      const lot = input.plannedLot ?? "?";
      return `non vérifié — check prévu au Lot ${lot}`;
    }
    return input.checkPasses ? "conforme" : "non conforme";
  }
  if (mode === "revue-modele") {
    if (!input.externalReviewDone) {
      return "non vérifié — revue externe non faite";
    }
    return input.externalReviewPasses ? "conforme" : "non conforme";
  }
  if (mode === "humain") {
    if (!input.humanProofProvided) {
      return "non vérifié — preuve humaine manquante";
    }
    return input.humanProofPasses ? "conforme" : "non conforme";
  }
  throw new Error(`mode inconnu: ${mode}`);
}

/** @deprecated alias — préférer resolveStatus({ mode: 'auto-ci', ... }) */
export function resolveAutoCiStatus(input) {
  return resolveStatus({ mode: "auto-ci", ...input });
}

/**
 * @param {RuleStatus[]} statuses
 * @returns {{ conforme: number, nonConforme: number, nonVerifie: number }}
 */
export function summarizeStatuses(statuses) {
  let conforme = 0;
  let nonConforme = 0;
  let nonVerifie = 0;
  for (const s of statuses) {
    if (s === "conforme") conforme += 1;
    else if (s === "non conforme") nonConforme += 1;
    else if (s.startsWith("non vérifié")) nonVerifie += 1;
    else throw new Error(`statut inconnu: ${s}`);
  }
  return { conforme, nonConforme, nonVerifie };
}

/** @deprecated */
export const summarizeAutoCiStatuses = summarizeStatuses;

/**
 * Une règle non vérifiée n'est jamais comptée comme conforme.
 * @param {RuleStatus} status
 */
export function countsAsConforme(status) {
  return status === "conforme";
}

/**
 * Ouvert = non conforme OU non vérifié.
 * @param {RuleStatus} status
 */
export function isOpenBlocking(status) {
  return status !== "conforme";
}

/**
 * @param {{ criticite: string, status: RuleStatus }[]} rules
 * @returns {'PASS' | 'FAIL'}
 */
export function milestoneVerdict(rules) {
  for (const r of rules) {
    if (
      (r.criticite === "critique" || r.criticite === "eleve") &&
      isOpenBlocking(r.status)
    ) {
      return "FAIL";
    }
  }
  return "PASS";
}
