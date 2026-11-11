#!/usr/bin/env node
/**
 * Recalcule `template/.kit/kit.lock` depuis les fichiers verrouillés du template.
 *
 * Usage:
 *   node scripts/build-kit-lock.mjs          # écrit le lock
 *   node scripts/build-kit-lock.mjs --check  # échoue si le lock n'est pas à jour
 *
 * Node pur — aucune dépendance npm.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");
const templateRoot = join(repoRoot, "template");
const lockPath = join(templateRoot, ".kit", "kit.lock");

/** Version du kit embarquée dans le lock (alignée sur le tag v0.1.0 à l'Étape 5). */
const KIT_VERSION = "0.1.0";

/**
 * Chemins verrouillés, relatifs à la racine du projet généré (= racine de `template/`).
 * Source de vérité pour le contenu de kit.lock.
 */
export const LOCKED_PATHS = [
  ".kit/rules/AGENTS-core.md",
  ".kit/scripts/check-kit-lock.mjs",
  ".github/CODEOWNERS",
];

/**
 * @param {Buffer | string} content
 * @returns {string}
 */
function sha256(content) {
  return createHash("sha256").update(content).digest("hex");
}

/**
 * @returns {{ version: string, files: Record<string, string> }}
 */
function buildLock() {
  /** @type {Record<string, string>} */
  const files = {};
  for (const rel of LOCKED_PATHS) {
    const abs = join(templateRoot, rel);
    files[rel] = sha256(readFileSync(abs));
  }
  return { version: KIT_VERSION, files };
}

/**
 * @param {{ version: string, files: Record<string, string> }} lock
 * @returns {string}
 */
function serialize(lock) {
  return `${JSON.stringify(lock, null, 2)}\n`;
}

function main() {
  const checkOnly = process.argv.includes("--check");
  const next = buildLock();
  const nextRaw = serialize(next);

  if (checkOnly) {
    let currentRaw;
    try {
      currentRaw = readFileSync(lockPath, "utf8");
    } catch {
      console.error(
        `template/.kit/kit.lock manquant ou illisible — lance: node scripts/build-kit-lock.mjs`,
      );
      process.exit(1);
    }

    if (currentRaw !== nextRaw) {
      console.error(
        `template/.kit/kit.lock n'est pas à jour — lance: node scripts/build-kit-lock.mjs`,
      );
      process.exit(1);
    }

    console.log(`template/.kit/kit.lock à jour (v${next.version})`);
    return;
  }

  writeFileSync(lockPath, nextRaw, "utf8");
  console.log(`Écrit ${lockPath} (v${next.version}, ${LOCKED_PATHS.length} fichiers)`);
}

main();
