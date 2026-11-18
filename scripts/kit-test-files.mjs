/**
 * Discover kit test files and classify DB vs unit (KIT-0015).
 */
import { readdirSync } from "node:fs";
import { join, relative } from "node:path";

const DB_FILES = new Set([
  "tests/db/audit-log.privileges.test.mjs",
  "tests/db/audit-resource.test.mjs",
  "tests/db/bootstrap.roles.test.mjs",
  "tests/db/harness.template-clone.test.mjs",
  "tests/db/ingest.privileges.test.mjs",
  "tests/db/org-fk-no-auth-access.test.mjs",
  "tests/db/tenant-rls.catalog.test.mjs",
  "tests/db/with-tenant.isolation.test.mjs",
  "tests/db/worker.privileges.test.mjs",
  "tests/core/action-audit.test.mjs",
  "tests/core/action-tenant-isolation.test.mjs",
  "tests/core/outbox-enqueue.test.mjs",
  "tests/core/required-audit-key.test.mjs",
  "tests/integrations/dispatch.test.mjs",
  "tests/integrations/purge.test.mjs",
  "tests/integrations/webhook-receive.test.mjs",
]);

const AUTH_UNIT = new Set([
  "tests/auth/facade-only-export.test.mjs",
  "tests/auth/schema-lint.auth.test.mjs",
]);

/** @param {string} repoRoot @param {string} dir @returns {string[]} */
export function listTestFiles(repoRoot, dir) {
  /** @type {string[]} */
  const out = [];
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const abs = join(dir, name.name);
    if (name.isDirectory()) out.push(...listTestFiles(repoRoot, abs));
    else if (name.isFile() && name.name.endsWith(".test.mjs")) {
      out.push(relative(repoRoot, abs).split("\\").join("/"));
    }
  }
  return out;
}

/** @param {string} rel */
export function isDbFile(rel) {
  if (DB_FILES.has(rel)) return true;
  return rel.startsWith("tests/auth/") && !AUTH_UNIT.has(rel);
}

/**
 * @param {string} repoRoot
 * @param {string[]} patterns
 * @returns {string[]}
 */
export function resolveTestPatterns(repoRoot, patterns) {
  if (patterns.length === 0 || patterns[0] === "tests/**/*.test.mjs") {
    return listTestFiles(repoRoot, join(repoRoot, "tests"));
  }
  return patterns.flatMap((p) => {
    if (!p.includes("*")) return [p];
    if (p.startsWith("tests/db/")) {
      return listTestFiles(repoRoot, join(repoRoot, "tests/db"));
    }
    if (p.startsWith("tests/auth/")) {
      return listTestFiles(repoRoot, join(repoRoot, "tests/auth"));
    }
    if (p.startsWith("tests/core/")) {
      return listTestFiles(repoRoot, join(repoRoot, "tests/core"));
    }
    return listTestFiles(repoRoot, join(repoRoot, "tests"));
  });
}
