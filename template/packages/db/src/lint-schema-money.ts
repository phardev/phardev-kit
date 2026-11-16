/**
 * Lint rules: monetary types, float justification, hashed tokens, indexes (issue #15).
 */
import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import type { LintIssue } from "./lint-types.ts";
import {
  getFloatReason,
  getIndexJustification,
  getMoneyKind,
  isHashedToken,
} from "./meta.ts";

const MONEY_NAME = /(amount|price|total|montant|cost|fee|salary)/i;
const FLOAT_TYPES = new Set(["PgReal", "PgDoublePrecision", "PgFloat8", "PgFloat4"]);

function tableLabel(table: PgTable): string {
  const { schema, name } = getTableConfig(table);
  return schema ? `${schema}.${name}` : name;
}

/** @param {PgTable} table */
export function lintMoneyAndFloat(table: PgTable, issues: LintIssue[]): void {
  const cfg = getTableConfig(table);
  const label = tableLabel(table);
  for (const col of cfg.columns) {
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
    } else if (MONEY_NAME.test(col.name) && FLOAT_TYPES.has(col.columnType)) {
      issues.push({
        rule: "money-type",
        table: label,
        column: col.name,
        message: "monetary column must use money() (integer cents or numeric)",
      });
    }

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
