#!/usr/bin/env node
/**
 * Schema linter CLI (ADR-0005 / ADR-0007 / ADR-0008).
 * Loads kit (`schema.ts`) + project (`schema/index.ts`) then listRegisteredTables().
 */
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const kitSchema = resolve(root, "src/schema.ts");
const projectSchema = resolve(root, "src/schema/index.ts");

await import(pathToFileURL(kitSchema).href);
if (existsSync(projectSchema)) {
  await import(pathToFileURL(projectSchema).href);
}

const { listRegisteredTables } = await import(
  pathToFileURL(resolve(root, "src/table-registry.ts")).href
);
const { lintSchema, formatLintIssues } = await import(
  pathToFileURL(resolve(root, "src/lint-schema.ts")).href
);

/** Known kit debt until proposal 008 (fk-required on audit actors). */
const KIT_LINT_DEBT = new Set([
  "fk-required\taudit.audit_log\tactor_user_id",
  "fk-required\taudit.audit_log\tactor_org_id",
]);

/** @param {{ rule: string, table?: string, column?: string }} issue */
function debtKey(issue) {
  return `${issue.rule}\t${issue.table ?? ""}\t${issue.column ?? ""}`;
}

const tables = listRegisteredTables();
const result = lintSchema([...tables]);
const blocking = result.issues.filter((i) => !KIT_LINT_DEBT.has(debtKey(i)));
const debt = result.issues.filter((i) => KIT_LINT_DEBT.has(debtKey(i)));

if (debt.length > 0) {
  console.warn(`schema lint kit debt (warn, #008):\n${formatLintIssues(debt)}`);
}

if (blocking.length > 0) {
  console.error(formatLintIssues(blocking));
  process.exit(1);
}

console.log(`schema lint ok (${tables.length} table(s))`);
