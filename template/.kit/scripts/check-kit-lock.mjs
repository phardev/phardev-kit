#!/usr/bin/env node
/**
 * Compare les empreintes sha256 des fichiers kit listés dans `.kit/kit.lock`.
 * Détecte aussi tout fichier sous `.kit/` absent du lock (sauf `kit.lock`).
 * Toute divergence → échec avec le message « fais une kit-proposal ».
 *
 * Node pur (node:crypto / node:fs / node:path) — aucune dépendance npm.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { findKitLockCoverageGaps } from "./kit-lock-coverage.mjs";

const KIT_PROPOSAL_MSG = "fais une kit-proposal";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "../..");
const kitDir = join(projectRoot, ".kit");
const lockPath = join(kitDir, "kit.lock");

/**
 * @param {Buffer | string} content
 * @returns {string}
 */
function sha256(content) {
  return createHash("sha256").update(content).digest("hex");
}

/**
 * Liste récursive des fichiers sous `.kit/`, chemins relatifs à la racine projet.
 * Exclut `.kit/kit.lock`.
 * @param {string} dir
 * @returns {string[]}
 */
function listKitFiles(dir) {
  /** @type {string[]} */
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listKitFiles(abs));
      continue;
    }
    if (!entry.isFile()) continue;
    const rel = relative(projectRoot, abs).split("\\").join("/");
    if (rel === ".kit/kit.lock") continue;
    out.push(rel);
  }
  return out;
}

function main() {
  if (!existsSync(lockPath)) {
    console.error(`.kit/kit.lock manquant — ${KIT_PROPOSAL_MSG}`);
    process.exit(1);
  }

  let raw;
  try {
    raw = readFileSync(lockPath, "utf8");
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.error(`.kit/kit.lock illisible (${reason}) — ${KIT_PROPOSAL_MSG}`);
    process.exit(1);
  }

  /** @type {unknown} */
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.error(`.kit/kit.lock illisible (JSON invalide: ${reason}) — ${KIT_PROPOSAL_MSG}`);
    process.exit(1);
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    console.error(
      `.kit/kit.lock au mauvais format: la racine doit être un objet — ${KIT_PROPOSAL_MSG}`,
    );
    process.exit(1);
  }

  const lock = /** @type {{ version?: unknown, files?: unknown }} */ (parsed);

  if (typeof lock.version !== "string" || lock.version.length === 0) {
    console.error(
      `.kit/kit.lock au mauvais format: "version" (string) requis — ${KIT_PROPOSAL_MSG}`,
    );
    process.exit(1);
  }

  if (
    lock.files === null ||
    typeof lock.files !== "object" ||
    Array.isArray(lock.files)
  ) {
    console.error(
      `.kit/kit.lock au mauvais format: "files" (objet chemin → sha256) requis — ${KIT_PROPOSAL_MSG}`,
    );
    process.exit(1);
  }

  const files = /** @type {Record<string, unknown>} */ (lock.files);
  let failed = false;

  for (const [relativePath, expectedHash] of Object.entries(files)) {
    if (typeof expectedHash !== "string" || !/^[a-f0-9]{64}$/.test(expectedHash)) {
      console.error(
        `${relativePath}: empreinte invalide dans kit.lock — ${KIT_PROPOSAL_MSG}`,
      );
      failed = true;
      continue;
    }

    const absolutePath = join(projectRoot, relativePath);

    if (!existsSync(absolutePath) || !statSync(absolutePath).isFile()) {
      console.error(`${relativePath}: manquant — ${KIT_PROPOSAL_MSG}`);
      failed = true;
      continue;
    }

    const actualHash = sha256(readFileSync(absolutePath));
    if (actualHash !== expectedHash) {
      console.error(`${relativePath}: empreinte divergente — ${KIT_PROPOSAL_MSG}`);
      failed = true;
    }
  }

  if (existsSync(kitDir) && statSync(kitDir).isDirectory()) {
    for (const found of listKitFiles(kitDir)) {
      if (!(found in files)) {
        console.error(
          `${found}: présent sous .kit/ mais absent du kit.lock — ${KIT_PROPOSAL_MSG}`,
        );
        failed = true;
      }
    }
  }

  const coverageGaps = findKitLockCoverageGaps(projectRoot, files, {
    existsSync,
    readdirSync,
    join,
    relative,
  });
  for (const found of coverageGaps) {
    console.error(
      `${found}: chemin kit absent du kit.lock — ${KIT_PROPOSAL_MSG}`,
    );
    failed = true;
  }

  if (failed) {
    process.exit(1);
  }

  console.log(`kit.lock OK (v${lock.version})`);
}

main();
