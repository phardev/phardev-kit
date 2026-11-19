import type { PgTable } from "drizzle-orm/pg-core";
import { lintTableColumns } from "./lint-schema-columns.ts";
import { lintMoneyAndFloat } from "./lint-schema-money.ts";
import { lintTableShape } from "./lint-schema-table.ts";
import {
  lintHashedTokens,
  lintIndexJustifications,
} from "./lint-schema-tokens.ts";
import type { LintIssue, LintResult } from "./lint-types.ts";

export type { LintIssue, LintResult } from "./lint-types.ts";

/**
 * Lint Drizzle tables against ADR-0005 / ADR-0007 / ADR-0008 rules.
 * Empty list (generated empty app schema) is compliant.
 */
export function lintSchema(tables: PgTable[]): LintResult {
  const issues: LintIssue[] = [];

  for (const table of tables) {
    if (!lintTableShape(table, issues)) continue;
    lintTableColumns(table, issues);
    lintMoneyAndFloat(table, issues);
    lintHashedTokens(table, issues);
    lintIndexJustifications(table, issues);
  }

  return { ok: issues.length === 0, issues };
}

/** Format issues for CLI / CI. */
export function formatLintIssues(issues: LintIssue[]): string {
  return issues
    .map((i) => {
      const loc = [i.table, i.column].filter(Boolean).join(".");
      return `[${i.rule}] ${loc}: ${i.message}`;
    })
    .join("\n");
}
