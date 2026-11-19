import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import type { LintIssue } from "./lint-types.ts";
import { lintIdForeignKey } from "./lint-schema-fk.ts";
import { tableLabel } from "./lint-schema-label.ts";
import { getClassification, getNullableReason } from "./meta.ts";

/** Column-level rules: classification, nullable, types, FK. */
export function lintTableColumns(table: PgTable, issues: LintIssue[]): void {
  const cfg = getTableConfig(table);
  const label = tableLabel(table);

  const fksByColumn = new Map<string, { onDelete: string | undefined }>();
  for (const fk of cfg.foreignKeys) {
    const ref = fk.reference();
    for (const col of ref.columns) {
      fksByColumn.set(col.name, { onDelete: fk.onDelete });
    }
  }

  for (const col of cfg.columns) {
    lintColumnMeta(label, col, issues);
    lintForbiddenColumnTypes(label, col, issues);
    lintIdForeignKey(label, col, fksByColumn, issues);
  }
}

function lintColumnMeta(
  label: string,
  col: { name: string; notNull: boolean },
  issues: LintIssue[],
): void {
  if (!getClassification(col)) {
    issues.push({
      rule: "classification",
      table: label,
      column: col.name,
      message: "column must have a data class (classify.*)",
    });
  }
  if (!col.notNull && !getNullableReason(col)) {
    issues.push({
      rule: "nullable-justified",
      table: label,
      column: col.name,
      message: 'nullable column must use nullable("reason")',
    });
  }
}

function lintForbiddenColumnTypes(
  label: string,
  col: { name: string; columnType: string },
  issues: LintIssue[],
): void {
  if (col.columnType === "PgSmallInt") {
    issues.push({
      rule: "forbidden-type",
      table: label,
      column: col.name,
      message:
        "smallint is forbidden for quantities/counts — use integer or numeric",
    });
  }
  if (
    col.columnType === "PgTimestamp" &&
    (col as { withTimezone?: boolean }).withTimezone !== true
  ) {
    issues.push({
      rule: "forbidden-type",
      table: label,
      column: col.name,
      message: "timestamp without time zone is forbidden — use timestamptz",
    });
  }
}
