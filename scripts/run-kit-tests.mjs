#!/usr/bin/env node
/**
 * Kit tests in two phases (KIT-0015):
 * 1) non-DB files — high concurrency, no process isolation (fast)
 * 2) DB files — per-file TEMPLATE clone, process isolation, shared password
 *
 * PHARDEV_TEST_CONCURRENCY caps workers (default min(cores, 8) unit / 4 DB).
 */
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { availableParallelism, cpus } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveTestPassword } from "../template/.kit/scripts/db-test/env.mjs";
import { syncLoginPasswords } from "../template/.kit/scripts/db-test/sync-logins.mjs";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const patterns = process.argv.slice(2);

/** Relative paths of kit tests that need a live disposable DB. */
const DB_FILES = new Set([
  "tests/db/audit-log.privileges.test.mjs",
  "tests/db/audit-resource.test.mjs",
  "tests/db/bootstrap.roles.test.mjs",
  "tests/db/harness.template-clone.test.mjs",
  "tests/db/tenant-rls.catalog.test.mjs",
  "tests/db/with-tenant.isolation.test.mjs",
  "tests/core/action-audit.test.mjs",
  "tests/core/action-tenant-isolation.test.mjs",
  "tests/core/required-audit-key.test.mjs",
  // all auth except pure unit carve-outs
]);

const AUTH_UNIT = new Set([
  "tests/auth/facade-only-export.test.mjs",
  "tests/auth/schema-lint.auth.test.mjs",
]);

/**
 * @param {string} dir
 * @returns {string[]}
 */
function listTestFiles(dir) {
  /** @type {string[]} */
  const out = [];
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const abs = join(dir, name.name);
    if (name.isDirectory()) out.push(...listTestFiles(abs));
    else if (name.isFile() && name.name.endsWith(".test.mjs")) {
      out.push(relative(repoRoot, abs).split("\\").join("/"));
    }
  }
  return out;
}

function isDbFile(rel) {
  if (DB_FILES.has(rel)) return true;
  if (rel.startsWith("tests/auth/") && !AUTH_UNIT.has(rel)) return true;
  return false;
}

function concurrency(cap) {
  const raw = process.env.PHARDEV_TEST_CONCURRENCY;
  if (raw !== undefined && raw !== "") {
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 1) {
      console.error("PHARDEV_TEST_CONCURRENCY must be a positive integer");
      process.exit(1);
    }
    return n;
  }
  const cores = availableParallelism?.() ?? cpus().length;
  return Math.max(1, Math.min(cores, cap));
}

/**
 * @param {string[]} files
 * @param {{ isolation: "none" | "process", conc: number, env?: Record<string, string> }} opts
 */
function runPhase(files, opts) {
  if (files.length === 0) return 0;
  const args = [
    "--import",
    "./scripts/register-repo-aliases.mjs",
    "--experimental-strip-types",
    "--test",
    `--test-isolation=${opts.isolation}`,
    `--test-concurrency=${opts.conc}`,
    "--test-force-exit",
    ...files,
  ];
  console.log(
    `run-kit-tests — isolation=${opts.isolation} concurrency=${opts.conc} files=${files.length}`,
  );
  const result = spawnSync(process.execPath, args, {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: "inherit",
    env: { ...process.env, ...opts.env },
  });
  return result.status ?? 1;
}

const all =
  patterns.length === 0
    ? listTestFiles(join(repoRoot, "tests"))
    : patterns[0] === "tests/**/*.test.mjs"
      ? listTestFiles(join(repoRoot, "tests"))
      : patterns.flatMap((p) => {
          if (p.includes("*")) {
            // Narrow helpers: tests/db/**/*.test.mjs etc.
            if (p.startsWith("tests/db/")) return listTestFiles(join(repoRoot, "tests/db"));
            if (p.startsWith("tests/auth/")) return listTestFiles(join(repoRoot, "tests/auth"));
            if (p.startsWith("tests/core/")) return listTestFiles(join(repoRoot, "tests/core"));
            return listTestFiles(join(repoRoot, "tests"));
          }
          return [p];
        });

const unique = [...new Set(all)];
const fullSuite = patterns.length === 0 || patterns[0] === "tests/**/*.test.mjs";

if (fullSuite) {
  const password = resolveTestPassword();
  await syncLoginPasswords();
  const unitFiles = unique.filter((f) => !isDbFile(f));
  const dbFiles = unique.filter((f) => isDbFile(f));

  // Process isolation: several unit files mutate shared module state
  // (appRoles / core registry). Flagged rather than lowering DB concurrency.
  // See tests/db/with-tenant.validate.test.mjs + tests/core/* afterEach resets.
  const unitStatus = runPhase(unitFiles, {
    isolation: "process",
    conc: concurrency(8),
  });
  if (unitStatus !== 0) process.exit(unitStatus);

  process.exit(
    runPhase(dbFiles, {
      isolation: "process",
      conc: concurrency(4),
      env: {
        PHARDEV_DB_TEST_PASSWORD: password,
        PHARDEV_LOGINS_SYNCED: "1",
        PHARDEV_TEST_CONCURRENCY: String(concurrency(4)),
      },
    }),
  );
}

{
  const password = resolveTestPassword();
  const dbish = unique.some((f) => isDbFile(f));
  if (dbish) await syncLoginPasswords();
  const conc = concurrency(dbish ? 4 : 8);
  process.exit(
    runPhase(unique, {
      isolation: dbish ? "process" : "none",
      conc,
      env: dbish
        ? {
            PHARDEV_DB_TEST_PASSWORD: password,
            PHARDEV_LOGINS_SYNCED: "1",
            PHARDEV_TEST_CONCURRENCY: String(conc),
          }
        : {},
    }),
  );
}
