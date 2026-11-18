#!/usr/bin/env node
/**
 * Toute action de liste sans paginationSchema → échec (#34).
 * Heuristique : fichiers d'actions dont le nom ou le defineAction name
 * contient list/search/findMany, et le fichier n'appelle pas paginationSchema.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const LIST_NAME = /\b(list|search|findMany|index)\b/i;
const ACTIONS_DIRS = [
  "packages/core/src/project/actions",
  "packages/core/src/project",
];

/**
 * @param {string} dir
 * @param {string[]} acc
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

  if (!/paginationSchema\s*\(/.test(src)) {
    violations.push(
      `${rel} — action de liste sans paginationSchema() (${nameMatches.join(", ") || "file"})`,
    );
  }
  return violations;
}

function main() {
  /** @type {string[]} */
  const files = [];
  for (const d of ACTIONS_DIRS) walkTs(join(ROOT, d), files);
  // Also scan packages/core/src/project/*.ts that define actions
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
