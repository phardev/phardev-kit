import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  mkdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const repoRoot = resolve(__dirname, "../..");
export const templateRoot = join(repoRoot, "template");

/**
 * Copie temporaire du projet généré (fichiers kit + github de méthode).
 * Ne touche jamais au template lui-même.
 * @returns {string} chemin absolu de la copie
 */
export function createProjectFixture() {
  const dir = mkdtempSync(join(tmpdir(), "phardev-kit-lock-"));
  cpSync(join(templateRoot, ".kit"), join(dir, ".kit"), { recursive: true });
  mkdirSync(join(dir, ".github"), { recursive: true });
  cpSync(join(templateRoot, ".github"), join(dir, ".github"), {
    recursive: true,
  });
  // Lot 7 — renovate.json verrouillé hors .github/
  if (existsSync(join(templateRoot, "renovate.json"))) {
    cpSync(join(templateRoot, "renovate.json"), join(dir, "renovate.json"));
  }
  mkdirSync(join(dir, ".cursor", "skills"), { recursive: true });
  mkdirSync(join(dir, ".claude", "skills"), { recursive: true });
  mkdirSync(join(dir, "skills", "local"), { recursive: true });
  mkdirSync(join(dir, "docs", "reference"), { recursive: true });
  mkdirSync(join(dir, "apps"), { recursive: true });
  mkdirSync(join(dir, "packages"), { recursive: true });
  // Lot 4b — engine paths are locked outside .kit/ (ADR-0020)
  cpSync(
    join(templateRoot, "packages/core/src/engine"),
    join(dir, "packages/core/src/engine"),
    { recursive: true },
  );
  return dir;
}

/**
 * @param {string} dir
 */
export function destroyProjectFixture(dir) {
  rmSync(dir, { recursive: true, force: true });
}

/**
 * @param {string} projectRoot
 * @param {string} scriptName
 * @param {string[]} [args]
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {{ status: number | null, stdout: string, stderr: string }}
 */
export function runKitScript(projectRoot, scriptName, args = [], env = {}) {
  const script = join(projectRoot, ".kit", "scripts", scriptName);
  const result = spawnSync(process.execPath, [script, ...args], {
    encoding: "utf8",
    cwd: projectRoot,
    env: { ...process.env, ...env },
  });
  return {
    status: result.status,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

/**
 * @param {string} projectRoot
 * @returns {{ status: number | null, stdout: string, stderr: string }}
 */
export function runCheckKitLock(projectRoot) {
  return runKitScript(projectRoot, "check-kit-lock.mjs");
}

/**
 * @param {string} projectRoot
 * @param {unknown} value
 */
export function writeKitLock(projectRoot, value) {
  writeFileSync(
    join(projectRoot, ".kit", "kit.lock"),
    typeof value === "string" ? value : `${JSON.stringify(value, null, 2)}\n`,
    "utf8",
  );
}

/**
 * @param {string} cwd
 * @param {string[]} args
 */
export function git(cwd, args) {
  return spawnSync("git", args, {
    cwd,
    encoding: "utf8",
  });
}

/**
 * Init git repo with one commit of current files; returns branch name `base`.
 * @param {string} dir
 * @returns {string} base ref name
 */
export function initGitBase(dir) {
  git(dir, ["init"]);
  git(dir, ["config", "user.email", "test@phardev.local"]);
  git(dir, ["config", "user.name", "phardev-kit-test"]);
  git(dir, ["checkout", "-b", "base"]);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-m", "base", "--allow-empty"]);
  return "base";
}
