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

  if (fullSuite) {
    // Phase 1 — unit purs (pas de next-dev / DB).
    const unitStatus = runTestPhase(
      repoRoot,
      unique.filter((f) => !needsDisposableDb(f)),
      { isolation: "process", conc: concurrency(8) },
    );
    if (unitStatus !== 0) shutdown(unitStatus);

    // Phase 2 — /ui-lab + tests/web (next-dev) : sérialisé, DB up.
    // Évite OOM / mort du serveur partagé sous concurrence 8 (Lot 9 + Lot 7).
    const uiWeb = unique.filter((f) => needsDisposableDb(f) && !isDbFile(f));
    if (uiWeb.length > 0) {
      const uiStatus = runTestPhase(repoRoot, uiWeb, {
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

    // Phase 3 — fichiers DB.
    shutdown(
      runTestPhase(repoRoot, unique.filter((f) => isDbFile(f)), {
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

  const conc = concurrency(dbish ? 4 : 8);
  shutdown(
    runTestPhase(repoRoot, unique, {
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
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  shutdown(1);
}
