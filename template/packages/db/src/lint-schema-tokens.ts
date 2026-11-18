import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import type { LintIssue } from "./lint-types.ts";
import { tableLabel } from "./lint-schema-label.ts";
import { getIndexJustification, isHashedToken } from "./meta.ts";

/** Skip auth schema — Better Auth owns token columns. */
export function lintHashedTokens(table: PgTable, issues: LintIssue[]): void {
  const cfg = getTableConfig(table);
  if (cfg.schema === "auth") return;
  const label = tableLabel(table);
  const names = new Set(cfg.columns.map((c) => c.name));
  for (const col of cfg.columns) {
    if (!isHashedToken(col)) continue;
    const expiry = `${col.name}_expires_at`;
    if (!names.has("expires_at") && !names.has(expiry)) {
      issues.push({
        rule: "hashed-token",
        table: label,
        column: col.name,
        message: `hashedToken requires expires_at or ${expiry}`,
      });
    }
  }
}

export function lintIndexJustifications(
  table: PgTable,
  issues: LintIssue[],
): void {
  const cfg = getTableConfig(table);
  const label = tableLabel(table);
  for (const idx of cfg.indexes) {
    if (getIndexJustification(idx)) continue;
    const name =
      (idx as { config?: { name?: string } }).config?.name ?? "(anonymous)";
    issues.push({
      rule: "index-justified",
      table: label,
      message: `index ${name} needs justifiedIndex("query it serves")`,
    });
  }
}
