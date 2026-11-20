#!/usr/bin/env node
/**
 * Échoue si un fichier sous un chemin kit n'est pas dans kit.lock
 * (sauf KIT_COVERAGE_PROJECT_ALLOWLIST). Empêche la régression ApoTrade :
 * auth / crypto / ui / integrations oubliés du lock → budgets-size sur du socle.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  findKitLockCoverageGaps,
} from "./kit-lock-coverage.mjs";

const KIT_PROPOSAL_MSG = "fais une kit-proposal";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "../..");
const lockPath = join(projectRoot, ".kit", "kit.lock");

function main() {
  if (!existsSync(lockPath)) {
    console.error(`.kit/kit.lock manquant — ${KIT_PROPOSAL_MSG}`);
    process.exit(1);
  }

  let lock;
  try {
    lock = JSON.parse(readFileSync(lockPath, "utf8"));
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.error(`.kit/kit.lock illisible (${reason}) — ${KIT_PROPOSAL_MSG}`);
    process.exit(1);
  }

  const files = lock?.files;
  if (files === null || typeof files !== "object" || Array.isArray(files)) {
    console.error(
      `.kit/kit.lock au mauvais format: "files" requis — ${KIT_PROPOSAL_MSG}`,
    );
    process.exit(1);
  }

  const gaps = findKitLockCoverageGaps(projectRoot, files, {
    existsSync,
    readdirSync,
    join,
    relative,
  });

  if (gaps.length > 0) {
    console.error(
      `kit.lock couverture incomplète — ${gaps.length} fichier(s) kit hors lock — ${KIT_PROPOSAL_MSG}`,
    );
    for (const g of gaps.slice(0, 80)) {
      console.error(`  ${g}`);
    }
    if (gaps.length > 80) {
      console.error(`  … +${gaps.length - 80} autres`);
    }
    process.exit(1);
  }

  console.log(
    `kit.lock couverture OK (${Object.keys(files).length} fichiers lock)`,
  );
}

main();
