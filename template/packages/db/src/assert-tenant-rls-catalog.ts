/**
 * Verify FORCE RLS in the live Postgres catalog (ADR-0007).
 * Metadata-only checks are not enough — tables with org_id must have
 * relrowsecurity + relforcerowsecurity and at least one pg_policies row.
 */

export type TenantRlsCatalogIssue = {
  schema: string;
  table: string;
  message: string;
};

export type TenantRlsCatalogResult = {
  ok: boolean;
  issues: TenantRlsCatalogIssue[];
};

type CatalogRow = {
  schema_name: string;
  table_name: string;
  relrowsecurity: boolean;
  relforcerowsecurity: boolean;
  policy_count: number | string | bigint;
};

/** SQL that lists every table with an org_id column and its RLS flags. */
export const TENANT_RLS_CATALOG_SQL = `
SELECT
  n.nspname AS schema_name,
  c.relname AS table_name,
  c.relrowsecurity,
  c.relforcerowsecurity,
  (
    SELECT count(*)::int
    FROM pg_policies p
    WHERE p.schemaname = n.nspname
      AND p.tablename = c.relname
  ) AS policy_count
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
JOIN pg_attribute a
  ON a.attrelid = c.oid
 AND a.attname = 'org_id'
 AND NOT a.attisdropped
 AND a.attnum > 0
WHERE c.relkind = 'r'
  AND n.nspname NOT IN ('pg_catalog', 'information_schema')
ORDER BY n.nspname, c.relname;
`;

/**
 * Evaluate catalog rows for tenant RLS compliance.
 * @param rows query result of TENANT_RLS_CATALOG_SQL
 */
export function evaluateTenantRlsCatalog(
  rows: readonly CatalogRow[],
): TenantRlsCatalogResult {
  const issues: TenantRlsCatalogIssue[] = [];

  for (const row of rows) {
    const label = `${row.schema_name}.${row.table_name}`;
    const policyCount = Number(row.policy_count);

    if (!row.relrowsecurity) {
      issues.push({
        schema: row.schema_name,
        table: row.table_name,
        message: `${label}: ROW LEVEL SECURITY must be ENABLED (pg_class.relrowsecurity)`,
      });
    }
    if (!row.relforcerowsecurity) {
      issues.push({
        schema: row.schema_name,
        table: row.table_name,
        message: `${label}: ROW LEVEL SECURITY must be FORCED (pg_class.relforcerowsecurity)`,
      });
    }
    if (!Number.isFinite(policyCount) || policyCount < 1) {
      issues.push({
        schema: row.schema_name,
        table: row.table_name,
        message: `${label}: at least one policy required (pg_policies)`,
      });
    }
  }

  return { ok: issues.length === 0, issues };
}
