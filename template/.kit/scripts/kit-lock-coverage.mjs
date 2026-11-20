/**
 * Politique de couverture kit.lock (ADR-0020).
 *
 * - Seuls les fichiers **listés** dans kit.lock sont verrouillés (empreinte).
 * - Sous un préfixe kit (`KIT_COVERAGE_PREFIXES`), tout fichier absent du lock
 *   échoue — sauf s'il est dans une **zone projet** (`KIT_COVERAGE_PROJECT_ALLOWLIST`).
 * - Hors préfixe kit (ex. `apps/`, `packages/core` hors `src/engine/`) : libre.
 *
 * Aligné avec `scripts/build-kit-lock.mjs` (LOCKED_PREFIXES / EXCLUDES).
 * Doc : `docs/kit-lock-zones.md` + AGENTS-core.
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
 * Zones projet sous un chemin kit — nouveaux fichiers OK sans kit-proposal.
 * Ajouter ici uniquement après décision explicite.
 */
export const KIT_COVERAGE_PROJECT_ALLOWLIST = [
  // Tables / schéma métier du projet
  "packages/db/src/schema/",
  // Adaptateurs d'intégration propres au projet
  "packages/integrations/src/adapters/",
  // Composants UI propres au projet (hors design system kit)
  "packages/ui/src/project/",
  // Artefact lock lui-même
  ".kit/kit.lock",
];

/**
 * Zones projet hors préfixe kit (documentées ; pas besoin d'allowlist couverture).
 * - packages/core/** hors src/engine/ (actions / règles métier)
 * - apps/**, docs/**, AGENTS.local.md, …
 */
export const KIT_PROJECT_ZONES_OUTSIDE_COVERAGE = [
  "packages/core/src/project/",
  "packages/core/ (hors src/engine/)",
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
