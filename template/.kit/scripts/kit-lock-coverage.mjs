/**
 * Politique de couverture kit.lock (ADR-0020).
 * Tout fichier sous un préfixe kit doit être dans kit.lock, sauf allowlist projet.
 *
 * Source de vérité pour le projet généré. Le repo kit
 * (`scripts/build-kit-lock.mjs`) doit rester aligné (LOCKED_PREFIXES ⊇ ces
 * préfixes packages / workflows ; LOCKED_PREFIX_EXCLUDES = allowlist schéma).
 */

export const KIT_COVERAGE_PREFIXES = [
  ".kit/",
  ".github/workflows/",
  "packages/auth/",
  "packages/config/",
  "packages/core/src/engine/",
  "packages/ui/",
  "packages/integrations/",
  "packages/db/src/",
];

/**
 * Fichiers / préfixes projet sous un chemin kit — hors kit.lock volontairement.
 * Ajouter ici uniquement après décision explicite (pas pour contourner un oubli).
 */
export const KIT_COVERAGE_PROJECT_ALLOWLIST = [
  // Schéma métier du projet (budgets + knip restent applicables)
  "packages/db/src/schema/",
  // Artefact lock lui-même
  ".kit/kit.lock",
];

const SKIP_DIRS = new Set([
  "node_modules",
  "dist",
  "build",
  "coverage",
  ".turbo",
  ".git",
]);

/**
 * @param {string} rel
 * @param {string[]} prefixes
 * @returns {boolean}
 */
export function pathMatchesPrefix(rel, prefixes) {
  return prefixes.some((p) => {
    if (p.endsWith("/")) return rel === p.slice(0, -1) || rel.startsWith(p);
    return rel === p;
  });
}

/**
 * @param {string} projectRoot
 * @param {{
 *   existsSync: typeof import("node:fs").existsSync,
 *   readdirSync: typeof import("node:fs").readdirSync,
 *   join: typeof import("node:path").join,
 *   relative: typeof import("node:path").relative,
 * }} io
 * @returns {string[]}
 */
export function listKitCoverageCandidates(projectRoot, io) {
  const { existsSync, readdirSync, join, relative } = io;
  /** @type {string[]} */
  const out = [];

  /**
   * @param {string} dir
   */
  function walk(dir) {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue;
      const abs = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(abs);
        continue;
      }
      if (!entry.isFile()) continue;
      out.push(relative(projectRoot, abs).split("\\").join("/"));
    }
  }

  for (const prefix of KIT_COVERAGE_PREFIXES) {
    walk(join(projectRoot, prefix));
  }
  return [...new Set(out)].sort();
}

/**
 * @param {string} projectRoot
 * @param {Set<string> | Record<string, unknown>} locked
 * @param {{
 *   existsSync: typeof import("node:fs").existsSync,
 *   readdirSync: typeof import("node:fs").readdirSync,
 *   join: typeof import("node:path").join,
 *   relative: typeof import("node:path").relative,
 * }} io
 * @returns {string[]} chemins kit absents du lock (hors allowlist)
 */
export function findKitLockCoverageGaps(projectRoot, locked, io) {
  const lockedSet =
    locked instanceof Set ? locked : new Set(Object.keys(locked ?? {}));
  return listKitCoverageCandidates(projectRoot, io).filter((rel) => {
    if (pathMatchesPrefix(rel, KIT_COVERAGE_PROJECT_ALLOWLIST)) return false;
    return !lockedSet.has(rel);
  });
}
