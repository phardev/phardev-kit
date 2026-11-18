import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import type { LintIssue } from "./lint-types.ts";
import { hasForceRls } from "./meta.ts";

/** Tenant timestamps + ENABLE/FORCE RLS + policy. */
export function lintTenantTable(
  table: PgTable,
  label: string,
  issues: LintIssue[],
): void {
  const cfg = getTableConfig(table);
  const columnNames = new Set(cfg.columns.map((c) => c.name));

  if (!columnNames.has("created_at") || !columnNames.has("updated_at")) {
    issues.push({
      rule: "tenant-timestamps",
      table: label,
      message:
        "tenant table (FK to auth.organization or org_id) must have created_at and updated_at (timestamptz)",
    });
  }

  if (!cfg.enableRLS) {
    issues.push({
      rule: "tenant-rls",
      table: label,
      message: "tenant table must ENABLE ROW LEVEL SECURITY",
    });
  }
  if (!hasForceRls(table)) {
    issues.push({
      rule: "tenant-rls",
      table: label,
      message:
        "tenant table must FORCE ROW LEVEL SECURITY (markForceRls / requireForceRls)",
    });
  }
  if (cfg.policies.length === 0) {
    issues.push({
      rule: "tenant-rls",
      table: label,
      message: "tenant table must declare at least one RLS policy",
    });
  }
}
