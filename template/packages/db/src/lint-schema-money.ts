/**
 * Lint rules: monetary types and float justification (issue #15).
 */
import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import type { LintIssue } from "./lint-types.ts";
import { tableLabel } from "./lint-schema-label.ts";
import { getFloatReason, getMoneyKind } from "./meta.ts";

const MONEY_NAME = /(amount|price|total|montant|cost|fee|salary)/i;
const FLOAT_TYPES = new Set(["PgReal", "PgDoublePrecision", "PgFloat8", "PgFloat4"]);

/** @param {PgTable} table */
export function lintMoneyAndFloat(table: PgTable, issues: LintIssue[]): void {
  const cfg = getTableConfig(table);
  const label = tableLabel(table);
  for (const col of cfg.columns) {
    lintMoneyColumn(label, col, issues);
    if (FLOAT_TYPES.has(col.columnType) && !getFloatReason(col)) {
      issues.push({
        rule: "float-justified",
        table: label,
        column: col.name,
        message: 'real/double require allowFloat("reason")',
      });
    }
  }
}

function lintMoneyColumn(
  label: string,
  col: { name: string; columnType: string },
  issues: LintIssue[],
): void {
  const money = getMoneyKind(col);
  if (money) {
    const ok =
      (money === "cents" && col.columnType === "PgInteger") ||
      (money === "numeric" && col.columnType === "PgNumeric");
    if (!ok) {
      issues.push({
        rule: "money-type",
        table: label,
        column: col.name,
        message: `money() must be integer (cents) or numeric — got ${col.columnType}`,
      });
    }
    return;
  }
  if (MONEY_NAME.test(col.name) && FLOAT_TYPES.has(col.columnType)) {
    issues.push({
      rule: "money-type",
      table: label,
      column: col.name,
      message: "monetary column must use money() (integer cents or numeric)",
    });
  }
}
