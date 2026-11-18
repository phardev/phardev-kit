#!/usr/bin/env node
/**
 * Toute action de liste sans paginationSchema ni plafond max → échec (#34 / #43).
 * Heuristique : fichiers d'actions dont le nom ou le defineAction name
 * contient list/search/findMany/index ; garde via paginationSchema() ou plafond maison.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const LIST_NAME = /\b(list|search|findMany|index)\b/i;
const ACTIONS_DIRS = [
  "packages/core/src/project/actions",
  "packages/core/src/project",
];

/** Constante / helper de plafond partagé (KIT-0016). */
const SHARED_CAP =
  /\b(?:MAX_PAGE_SIZE|maxPageSize|maxLimit|MAX_[A-Z0-9_]*(?:PAGE|LIMIT|TAKE)[A-Z0-9_]*)\b/;

/** Champ limit/pageSize/take borné par `.max(...)`. */
const FIELD_CAP =
  /\b(?:limit|pageSize|page_size|take)\b[\s\S]{0,160}?\.max\s*\(/;

/**
 * @param {string} dir
 * @param {string[]} [acc]
 */
function walkTs(dir, acc = []) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const e of entries) {
    const abs = join(dir, e.name);
    if (e.isDirectory()) walkTs(abs, acc);
    else if (e.isFile() && /\.tsx?$/.test(e.name) && !e.name.endsWith(".test.ts")) {
      acc.push(abs);
    }
  }
  return acc;
}

/**
 * Garde pagination : `paginationSchema()` ou plafond max maison / partagé.
 * @param {string} src
 */
export function hasPaginationGuard(src) {
  if (/paginationSchema\s*\(/.test(src)) return true;
  if (SHARED_CAP.test(src)) return true;
  if (FIELD_CAP.test(src)) return true;
  return false;
}

/**
 * @param {string} src
 * @param {string} rel
 * @returns {string[]}
 */
export function findListActionsWithoutPagination(src, rel) {
  /** @type {string[]} */
  const violations = [];
  if (!/define(?:Public)?Action\s*\(/.test(src)) return violations;

  const nameMatches = [...src.matchAll(/name:\s*["'`]([^"'`]+)["'`]/g)].map(
    (m) => m[1],
  );
  const fileLooksList = LIST_NAME.test(rel);
  const actionLooksList = nameMatches.some((n) => LIST_NAME.test(n));
  if (!fileLooksList && !actionLooksList) return violations;

  if (!hasPaginationGuard(src)) {
    violations.push(
      `${rel} — action de liste sans paginationSchema() ni plafond max (${nameMatches.join(", ") || "file"})`,
    );
  }
  return violations;
}

function main() {
  /** @type {string[]} */
  const files = [];
  for (const d of ACTIONS_DIRS) walkTs(join(ROOT, d), files);
  const uniq = [...new Set(files)];
  /** @type {string[]} */
  const violations = [];
  for (const abs of uniq) {
    const rel = relative(ROOT, abs).split("\\").join("/");
    const src = readFileSync(abs, "utf8");
    violations.push(...findListActionsWithoutPagination(src, rel));
  }
  if (violations.length) {
    console.error("pagination-lint — échecs :");
    for (const v of violations) console.error(`  ${v}`);
    process.exit(1);
  }
  console.log(`pagination-lint — OK (${uniq.length} fichier(s) scannés)`);
}

if (process.argv[1]?.endsWith("pagination-lint.mjs")) {
  main();
}
