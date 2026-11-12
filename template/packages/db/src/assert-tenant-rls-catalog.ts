/**
 * Verify FORCE RLS in the live Postgres catalog (ADR-0007 / #24).
 * Tenant tables: column org_id OR FK to auth.organization.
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

/** Lists tenant tables (org_id column OR FK → auth.organization) + RLS flags. */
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
WHERE c.relkind = 'r'
  AND n.nspname NOT IN ('pg_catalog', 'information_schema', 'auth')
  AND (
    EXISTS (
      SELECT 1
      FROM pg_attribute a
      WHERE a.attrelid = c.oid
        AND a.attname = 'org_id'
        AND NOT a.attisdropped
        AND a.attnum > 0
    )
    OR EXISTS (
      SELECT 1
      FROM pg_constraint con
      JOIN pg_class ft ON ft.oid = con.confrelid
      JOIN pg_namespace fn ON fn.oid = ft.relnamespace
      WHERE con.conrelid = c.oid
        AND con.contype = 'f'
        AND fn.nspname = 'auth'
        AND ft.relname = 'organization'
    )
  )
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
