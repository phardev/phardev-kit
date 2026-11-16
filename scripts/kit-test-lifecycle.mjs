/**
 * Start/stop disposable Postgres around kit test runs (KIT-0015).
 */
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function stopDisposableDb() {
  if (process.env.PHARDEV_SKIP_DB_TEST_DOWN === "1") return;
  console.log("run-kit-tests — db:test:down");
  spawnSync(process.execPath, [join(repoRoot, "scripts/db-test-down.mjs")], {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: "inherit",
    env: process.env,
  });
}

/**
 * @param {(code: number, reason?: string) => void} shutdown
 */
export function installSignalTeardown(shutdown) {
  process.on("SIGINT", () => shutdown(130, "SIGINT — stopping disposable DB"));
  process.on("SIGTERM", () => shutdown(143, "SIGTERM — stopping disposable DB"));
}

/**
 * @param {string} repoRoot
 * @param {string[]} files
 * @param {{ isolation: "none" | "process", conc: number, env?: Record<string, string> }} opts
 */
export function runTestPhase(repoRoot, files, opts) {
  if (files.length === 0) return 0;
  console.log(
    `run-kit-tests — isolation=${opts.isolation} concurrency=${opts.conc} files=${files.length}`,
  );
  const result = spawnSync(
    process.execPath,
    [
      "--import",
      "./scripts/register-repo-aliases.mjs",
      "--experimental-strip-types",
      "--test",
      `--test-isolation=${opts.isolation}`,
      `--test-concurrency=${opts.conc}`,
      "--test-force-exit",
      ...files,
    ],
    {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: "inherit",
      env: { ...process.env, ...opts.env },
    },
  );
  return result.status ?? 1;
}

