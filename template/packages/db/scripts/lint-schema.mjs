#!/usr/bin/env node
/**
 * Schema linter CLI (ADR-0005 / ADR-0007 / ADR-0008).
 * Usage: node scripts/lint-schema.mjs [path-to-schema-module]
 * Default: ../src/schema.ts (empty schemas → exit 0).
 */
import { pathToFileURL } from "node:url";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const target = resolve(
  process.cwd(),
  process.argv[2] ?? resolve(__dirname, "../src/schema.ts"),
);

const mod = await import(pathToFileURL(target).href);
const { lintSchema, formatLintIssues } = await import(
  pathToFileURL(resolve(__dirname, "../src/lint-schema.ts")).href
);

/** Collect PgTable exports (and nested schema.table values). */
function collectTables(value, out = []) {
  if (!value || typeof value !== "object") return out;
  if (typeof value === "object" && value._ && value._.name && value._.columns) {
    out.push(value);
    return out;
  }
  for (const v of Object.values(value)) {
    if (v && typeof v === "object" && v._ && v._.name && v._.columns) {
      out.push(v);
    }
  }
  return out;
}

const tables = collectTables(mod);
const result = lintSchema(tables);

if (!result.ok) {
  console.error(formatLintIssues(result.issues));
  process.exit(1);
}

console.log(`schema lint ok (${tables.length} table(s))`);
