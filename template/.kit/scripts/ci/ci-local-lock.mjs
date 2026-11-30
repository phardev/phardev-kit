/**
 * Verrou exclusif : un seul `pnpm ci:local` à la fois **par projet**.
 * mkdir atomique sous os.tmpdir() — nom dérivé du slug (#108 / kit-proposal 027).
 */
import {
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  deriveCiLocalLockDirName,
  resolveProjectSlug,
} from "../db-test/env.mjs";

/**
 * @returns {() => void} release
 * Env `CI_LOCAL_SKIP_LOCK=1` : no-op (appel imbriqué depuis le ci:local kit).
 */
export function acquireCiLocalLock() {
  if (process.env.CI_LOCAL_SKIP_LOCK === "1") {
    return () => {};
  }
  const slug = resolveProjectSlug();
  const lockDir = join(tmpdir(), deriveCiLocalLockDirName(slug));
  const pidFile = join(lockDir, "pid");
  try {
    mkdirSync(lockDir);
  } catch (err) {
    const code = /** @type {NodeJS.ErrnoException} */ (err).code;
    if (code !== "EEXIST") throw err;
    let holder = "?";
    try {
      holder = readFileSync(pidFile, "utf8").trim() || "?";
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
        `ci:local déjà en cours pour « ${slug} » (pid ${holder}). Un seul agent à la fois sur ce projet — attendre ou tuer le processus.`,
      );
    }
    // Stale lock
    rmSync(lockDir, { recursive: true, force: true });
    mkdirSync(lockDir);
  }
  writeFileSync(pidFile, String(process.pid));
  return () => {
    try {
      rmSync(lockDir, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
  };
}
