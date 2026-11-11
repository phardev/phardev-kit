import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import {
  getClassification,
  getNullableReason,
  hasExplicitOnDelete,
  hasForceRls,
  isDefinedTable,
  isPkUuidV7,
} from "./meta.ts";

export type LintIssue = {
  rule: string;
  table?: string;
  column?: string;
  message: string;
};

export type LintResult = {
  ok: boolean;
  issues: LintIssue[];
};

function tableLabel(table: PgTable): string {
  const { schema, name } = getTableConfig(table);
  return schema ? `${schema}.${name}` : name;
}

function isIdColumn(name: string): boolean {
  return /_id$/i.test(name);
}

/**
 * Lint Drizzle tables against ADR-0005 / ADR-0007 / ADR-0008 rules.
 * Empty list (generated empty app schema) is compliant.
 */
export function lintSchema(tables: PgTable[]): LintResult {
  const issues: LintIssue[] = [];

  for (const table of tables) {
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
      continue;
    }

    if (/_test$/i.test(shortName) || /^backup_/i.test(shortName)) {
      issues.push({
        rule: "forbidden-table-name",
        table: label,
        message: `table name "${shortName}" is forbidden (*_test / backup_*)`,
      });
    }

    const columnNames = new Set(cfg.columns.map((c) => c.name));
    const hasOrgId = columnNames.has("org_id");

    const pkColumns = cfg.columns.filter((c) => c.primary);
    if (pkColumns.length === 0) {
      issues.push({
        rule: "pk-uuid-v7",
        table: label,
        message: "table must declare a primary key via pkUuidV7()",
      });
    } else {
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

    if (hasOrgId) {
      if (!columnNames.has("created_at") || !columnNames.has("updated_at")) {
        issues.push({
          rule: "tenant-timestamps",
          table: label,
          message:
            "tenant table (org_id) must have created_at and updated_at (timestamptz)",
        });
      }

      if (!cfg.enableRLS) {
        issues.push({
          rule: "tenant-rls",
          table: label,
          message: "table with org_id must ENABLE ROW LEVEL SECURITY",
        });
      }
      if (!hasForceRls(table)) {
        issues.push({
          rule: "tenant-rls",
          table: label,
          message:
            "table with org_id must FORCE ROW LEVEL SECURITY (markForceRls / requireForceRls)",
        });
      }
      if (cfg.policies.length === 0) {
        issues.push({
          rule: "tenant-rls",
          table: label,
          message: "table with org_id must declare at least one RLS policy",
        });
      }
    }

    const fksByColumn = new Map<
      string,
      { onDelete: string | undefined }
    >();
    for (const fk of cfg.foreignKeys) {
      const ref = fk.reference();
      for (const col of ref.columns) {
        fksByColumn.set(col.name, { onDelete: fk.onDelete });
      }
    }

    for (const col of cfg.columns) {
      const classif = getClassification(col);
      if (!classif) {
        issues.push({
          rule: "classification",
          table: label,
          column: col.name,
          message: "column must have a data class (classify.*)",
        });
      }

      if (!col.notNull) {
        const reason = getNullableReason(col);
        if (!reason) {
          issues.push({
            rule: "nullable-justified",
            table: label,
            column: col.name,
            message: 'nullable column must use nullable("reason")',
          });
        }
      }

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

      if (isIdColumn(col.name)) {
        const fk = fksByColumn.get(col.name);
        if (!fk) {
          // Exception unique org_id : FK vers organisations en Lot 4c (auth).
          // À retirer en 4c — ne pas étendre à d'autres colonnes.
          if (col.name === "org_id") {
            continue;
          }
          issues.push({
            rule: "fk-required",
            table: label,
            column: col.name,
            message: `*_id column must have a real foreign key`,
          });
        } else if (!hasExplicitOnDelete(col)) {
          issues.push({
            rule: "fk-on-delete",
            table: label,
            column: col.name,
            message: `foreign key on ${col.name} must set ON DELETE explicitly`,
          });
        }
      }
    }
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
