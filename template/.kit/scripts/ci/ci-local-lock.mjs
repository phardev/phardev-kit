/**
 * Verrou exclusif : un seul `pnpm ci:local` à la fois sur la machine.
 * mkdir atomique sous os.tmpdir().
 */
import {
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const LOCK_DIR = join(tmpdir(), "phardev-ci-local.lock.d");
const PID_FILE = join(LOCK_DIR, "pid");

/**
 * @returns {() => void} release
 * Env `CI_LOCAL_SKIP_LOCK=1` : no-op (appel imbriqué depuis le ci:local kit).
 */
export function acquireCiLocalLock() {
  if (process.env.CI_LOCAL_SKIP_LOCK === "1") {
    return () => {};
  }
  try {
    mkdirSync(LOCK_DIR);
  } catch (err) {
    const code = /** @type {NodeJS.ErrnoException} */ (err).code;
    if (code !== "EEXIST") throw err;
    let holder = "?";
    try {
      holder = readFileSync(PID_FILE, "utf8").trim() || "?";
    } catch {
      /* ignore */
    }
    let alive = false;
    const pid = Number(holder);
    if (Number.isInteger(pid) && pid > 0) {
      try {
        process.kill(pid, 0);
        alive = true;
      } catch {
        alive = false;
      }
    }
    if (alive) {
      throw new Error(
        `ci:local déjà en cours (pid ${holder}). Un seul agent à la fois — attendre ou tuer le processus.`,
      );
    }
    // Stale lock
    rmSync(LOCK_DIR, { recursive: true, force: true });
    mkdirSync(LOCK_DIR);
  }
  writeFileSync(PID_FILE, String(process.pid));
  return () => {
    try {
      rmSync(LOCK_DIR, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
  };
}
