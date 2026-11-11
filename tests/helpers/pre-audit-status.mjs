/**
 * Statuts auto-ci du skill pre-audit (KIT-0025).
 * @typedef {'conforme' | 'non conforme' | `non vérifié — check prévu au Lot ${string}`} AutoCiStatus
 */

/**
 * @param {{ checkExists: boolean, checkPasses?: boolean, plannedLot?: string }} input
 * @returns {AutoCiStatus}
 */
export function resolveAutoCiStatus(input) {
  const { checkExists, checkPasses, plannedLot } = input;
  if (!checkExists) {
    const lot = plannedLot ?? "?";
    return `non vérifié — check prévu au Lot ${lot}`;
  }
  if (checkPasses) return "conforme";
  return "non conforme";
}

/**
 * @param {AutoCiStatus[]} statuses
 * @returns {{ conforme: number, nonConforme: number, nonVerifie: number }}
 */
export function summarizeAutoCiStatuses(statuses) {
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

/**
 * Une règle non vérifiée n'est jamais comptée comme conforme.
 * @param {AutoCiStatus} status
 * @returns {boolean}
 */
export function countsAsConforme(status) {
  return status === "conforme";
}

/**
 * Critique/élevé ouvert = non conforme OU non vérifié.
 * @param {AutoCiStatus} status
 * @returns {boolean}
 */
export function isOpenBlocking(status) {
  return status !== "conforme";
}
