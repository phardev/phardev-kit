#!/usr/bin/env node
/**
 * Sync disposable DB port/container into local env files (#117 / 031).
 * Writes only inside the current checkout — never follows a symlink whose
 * realpath escapes the project root (worktree isolation).
 *
 * Never regenerates secrets — only DATABASE_URL / AUTH_DATABASE_URL ports
 * and PHARDEV_DB_TEST_* harness keys.
 */
import {
  existsSync,
  lstatSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { applySync } from "./env-sync-db-port-apply.mjs";
import { getDbPort, getDbTestContainerName, getProjectRoot } from "./env.mjs";

const REL_TARGETS = [".env", ".env.local", "apps/web/.env.local"];

/**
 * Refuse paths whose realpath escapes projectRoot (symlink to another checkout).
 * @param {string} projectRoot
 * @param {string} absPath
 * @returns {string|null} error message or null if OK
 */
export function assertEnvPathInsideProject(projectRoot, absPath) {
  const rootReal = realpathSync(projectRoot);
  if (!existsSync(absPath)) {
    return `fichier manquant : ${absPath}`;
  }
  let targetReal;
  try {
    targetReal = realpathSync(absPath);
  } catch {
    return `impossible de résoudre : ${absPath}`;
  }
  const rel = relative(rootReal, targetReal);
  if (rel.startsWith(`..${sep}`) || rel === "..") {
    return (
      `env:sync-db-port — refuse d'écrire hors du checkout courant : ${absPath}` +
      ` → ${targetReal} (hors de ${rootReal}). ` +
      `Édite uniquement le .env de ce worktree (pas de symlink vers un autre dépôt).`
    );
  }
  return null;
}

/**
 * @param {string} projectRoot
 * @param {string[]} relTargets
 * @returns {{ abs: string, rel: string }[]}
 */
export function resolveEnvSyncTargets(projectRoot, relTargets = REL_TARGETS) {
  return relTargets.map((rel) => ({
    rel,
    abs: join(projectRoot, rel),
  }));
}

function main() {
  const projectRoot = getProjectRoot();
  const targets = resolveEnvSyncTargets(projectRoot);

  for (const { abs } of targets) {
    const err = assertEnvPathInsideProject(projectRoot, abs);
    if (err) {
      console.error(err);
      process.exit(1);
    }
  }

  const port = String(getDbPort());
  const container = getDbTestContainerName();
  console.log(`env:sync-db-port — cible ${container} :${port} (root ${projectRoot})`);
  let total = 0;
  for (const { abs, rel } of targets) {
    // lstat: detect symlink before write (message already covered by assert)
    if (lstatSync(abs).isSymbolicLink()) {
      const real = realpathSync(abs);
      console.log(`  ${rel}: symlink → ${real} (dans le checkout)`);
    }
    const before = readFileSync(abs, "utf8");
    const { lines, changes } = applySync(before.split("\n"), port, container);
    const after = lines.join("\n");
    if (after === before) {
      console.log(`  ${rel}: inchangé`);
      continue;
    }
    writeFileSync(abs, after.endsWith("\n") ? after : `${after}\n`, {
      mode: 0o600,
    });
    total += changes.length;
    console.log(`  ${rel}:`);
    for (const c of changes) console.log(`    - ${c}`);
  }
  console.log(`env:sync-db-port — ${total} changement(s)`);
}

const isMain =
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isMain) {
  main();
}
