import { spawnSync } from "node:child_process";
import {
  cpSync,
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
 * Copie temporaire du projet généré (fichiers kit uniquement).
 * Ne touche jamais au template lui-même.
 * @returns {string} chemin absolu de la copie
 */
export function createProjectFixture() {
  const dir = mkdtempSync(join(tmpdir(), "phardev-kit-lock-"));
  cpSync(join(templateRoot, ".kit"), join(dir, ".kit"), { recursive: true });
  mkdirSync(join(dir, ".github"), { recursive: true });
  cpSync(
    join(templateRoot, ".github", "CODEOWNERS"),
    join(dir, ".github", "CODEOWNERS"),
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
 * @returns {{ status: number | null, stdout: string, stderr: string }}
 */
export function runCheckKitLock(projectRoot) {
  const script = join(projectRoot, ".kit", "scripts", "check-kit-lock.mjs");
  const result = spawnSync(process.execPath, [script], {
    encoding: "utf8",
    cwd: projectRoot,
  });
  return {
    status: result.status,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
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
