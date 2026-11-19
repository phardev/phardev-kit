import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import type { LintIssue } from "./lint-types.ts";
import { tableLabel } from "./lint-schema-label.ts";
import { lintTenantTable } from "./lint-schema-tenant.ts";
import { isDefinedTable, isPkUuidV7 } from "./meta.ts";
import { isTenantTable } from "./tenant-table.ts";

/** Table-level rules: defineTable, name, PK, tenant. */
export function lintTableShape(table: PgTable, issues: LintIssue[]): boolean {
  const cfg = getTableConfig(table);
  const label = tableLabel(table);
  const shortName = cfg.name;

  if (!isDefinedTable(table)) {
    issues.push({
      rule: "defineTable-required",
      table: label,
      message:
        "utilise defineTable : sans métadonnées, classification, FK et RLS ne peuvent pas être vérifiées",
    });
    return false;
  }

  lintForbiddenTableName(shortName, label, issues);
  lintPrimaryKey(cfg.columns, label, issues);
  if (isTenantTable(table)) lintTenantTable(table, label, issues);
  return true;
}

function lintForbiddenTableName(
  shortName: string,
  label: string,
  issues: LintIssue[],
): void {
  if (/_test$/i.test(shortName) || /^backup_/i.test(shortName)) {
    issues.push({
      rule: "forbidden-table-name",
      table: label,
      message: `table name "${shortName}" is forbidden (*_test / backup_*)`,
    });
  }
}

function lintPrimaryKey(
  columns: { primary?: boolean; name: string }[],
  label: string,
  issues: LintIssue[],
): void {
  const pkColumns = columns.filter((c) => c.primary);
  if (pkColumns.length === 0) {
    issues.push({
      rule: "pk-uuid-v7",
      table: label,
      message: "table must declare a primary key via pkUuidV7()",
    });
    return;
  }
  for (const pk of pkColumns) {
    if (!isPkUuidV7(pk)) {
      issues.push({
        rule: "pk-uuid-v7",
        table: label,
        column: pk.name,
        message: "primary key must come from pkUuidV7()",
      });
    }
  }
}
