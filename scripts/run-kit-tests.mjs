#!/usr/bin/env node
/**
 * Kit tests — two phases + always db:test:down (KIT-0015).
 */
import { availableParallelism, cpus } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveTestPassword } from "../template/.kit/scripts/db-test/env.mjs";
import { syncLoginPasswords } from "../template/.kit/scripts/db-test/sync-logins.mjs";
import { isDbFile, resolveTestPatterns } from "./kit-test-files.mjs";
import {
  installSignalTeardown,
  runTestPhase,
  stopDisposableDb,
} from "./kit-test-lifecycle.mjs";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const patterns = process.argv.slice(2);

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
  return Math.max(1, Math.min(availableParallelism?.() ?? cpus().length, cap));
}

let tearingDown = false;
function shutdown(code, reason) {
  if (tearingDown) return;
  tearingDown = true;
  if (reason) console.error(`\nrun-kit-tests — ${reason}`);
  stopDisposableDb();
  process.exit(code);
}

installSignalTeardown(shutdown);

const unique = [...new Set(resolveTestPatterns(repoRoot, patterns))];
const fullSuite =
  patterns.length === 0 || patterns[0] === "tests/**/*.test.mjs";

/** Next-dev /ui-lab suites need process isolation + disposable DB (KIT-0015). */
function needsDisposableDb(rel) {
  return (
    isDbFile(rel) ||
    /^tests\/ui\/ui-lab-(browser|screens)\.test\.mjs$/.test(rel) ||
    /^tests\/web\//.test(rel)
  );
}

try {
  const password = resolveTestPassword();
  const dbish = fullSuite || unique.some((f) => needsDisposableDb(f));
  if (dbish) await syncLoginPasswords();

  // Always phase next-dev (/ui-lab, tests/web) serially — shared Turbopack
  // lock. Applies to full suite AND `pnpm test:ui` (ci:local zones).
  const unitFiles = unique.filter((f) => !needsDisposableDb(f));
  const uiWebFiles = unique.filter((f) => needsDisposableDb(f) && !isDbFile(f));
  const dbFiles = unique.filter((f) => isDbFile(f));
  const hasPhased = uiWebFiles.length > 0 || dbFiles.length > 0;

  if (fullSuite || hasPhased) {
    if (unitFiles.length > 0) {
      const unitStatus = runTestPhase(repoRoot, unitFiles, {
        isolation: "process",
        conc: concurrency(8),
      });
      if (unitStatus !== 0) shutdown(unitStatus);
    }

    if (uiWebFiles.length > 0) {
      const uiStatus = runTestPhase(repoRoot, uiWebFiles, {
        isolation: "process",
        conc: 1,
        env: {
          PHARDEV_DB_TEST_PASSWORD: password,
          PHARDEV_LOGINS_SYNCED: "1",
          PHARDEV_TEST_CONCURRENCY: "1",
        },
      });
      if (uiStatus !== 0) shutdown(uiStatus);
    }

    shutdown(
      runTestPhase(repoRoot, dbFiles, {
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

  const conc = concurrency(8);
  shutdown(
    runTestPhase(repoRoot, unique, {
      isolation: "none",
      conc,
      env: {},
    }),
  );
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  shutdown(1);
}
