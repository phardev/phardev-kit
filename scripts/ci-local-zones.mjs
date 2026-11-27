/**
 * Zone mapping for kit-repo `pnpm ci:local` (touched paths → test:* scripts).
 * UI unit vs Playwright browser are split (#83).
 * Plan selection may list `test:ui:browser` when e2eEnabled=true ;
 * kit `ci:local` never *runs* it (see kitCiLocalTestScriptsForPaths).
 */

/**
 * Full plan including optional browser script (selection only — may list Playwright).
 * @param {string[]} paths
 * @param {{ e2eEnabled?: boolean }} [opts]
 * @returns {string[]}
 */
export function kitTestScriptsForPaths(paths, opts = {}) {
  const e2eEnabled = opts.e2eEnabled === true;
  /** @type {Set<string>} */
  const scripts = new Set();
  for (const p of paths) {
    const n = p.replace(/\\/g, "/");
    if (
      n.startsWith("tests/db/") ||
      n.startsWith("template/packages/db/") ||
      n.includes("/crypto/")
    ) {
      scripts.add("test:db");
    }
    if (n.startsWith("tests/auth/") || n.startsWith("template/packages/auth/")) {
      scripts.add("test:auth");
    }
    if (
      n.startsWith("tests/core/") ||
      n.startsWith("template/packages/core/")
    ) {
      scripts.add("test:core");
    }
    if (n.startsWith("tests/api/") || n.startsWith("template/apps/api/")) {
      scripts.add("test:api");
    }
    if (n.startsWith("tests/web/") || n.startsWith("template/apps/web/")) {
      scripts.add("test:web");
    }
    if (
      n.startsWith("tests/worker/") ||
      n.startsWith("template/apps/worker/")
    ) {
      scripts.add("test:worker");
    }
    if (
      n.startsWith("tests/ui/") ||
      n.startsWith("template/packages/ui/")
    ) {
      scripts.add("test:ui");
      if (e2eEnabled) {
        scripts.add("test:ui:browser");
      }
    }
    if (
      n.startsWith("tests/ci/") ||
      n.startsWith("template/.kit/scripts/ci/") ||
      n.startsWith("template/.kit/scripts/e2e/") ||
      n.startsWith("scripts/ci-local")
    ) {
      scripts.add("test:ci");
    }
  }
  return [...scripts].toSorted();
}

/**
 * Scripts actually executed by kit `ci:local` — never Playwright / test:ui:browser.
 * @param {string[]} paths
 * @param {{ e2eEnabled?: boolean }} [opts]
 * @returns {string[]}
 */
export function kitCiLocalTestScriptsForPaths(paths, opts = {}) {
  return kitTestScriptsForPaths(paths, opts).filter(
    (s) => s !== "test:ui:browser",
  );
}

/** Scripts that need disposable Postgres for kit-repo ci:local (no browser). */
export const KIT_TEST_SCRIPTS_NEEDING_DB = [
  "test:db",
  "test:core",
  "test:auth",
  "test:web",
  "test:api",
  "test:worker",
];
