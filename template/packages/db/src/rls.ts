import { sql } from "drizzle-orm";
import { pgPolicy, type PgTable } from "drizzle-orm/pg-core";
import { markForceRls } from "./meta.ts";

/**
 * Tenant predicate: empty / missing setting → NULL uuid → no row match, no error.
 * (ADR-0007)
 */
export const tenantOrgSql = sql`org_id = nullif(current_setting('app.org_id', true), '')::uuid`;

/**
 * Session user GUC for policies that filter by actor (`user_id = …`).
 * Empty / missing → NULL uuid → no row match, no error. (ADR-0007)
 */
export const sessionUserSql = sql`nullif(current_setting('app.user_id', true), '')::uuid`;

/**
 * Isolation policy for tenant tables. Pair with ENABLE + FORCE RLS in SQL
 * (Drizzle has no forceRLS helper yet — see forceRlsSql / markForceRls).
 */
export function tenantIsolationPolicy(name = "tenant_isolation") {
  return pgPolicy(name, {
    as: "permissive",
    for: "all",
    to: "public",
    using: tenantOrgSql,
    withCheck: tenantOrgSql,
  });
}

/** Cross-tenant access for role `worker` (no BYPASSRLS — ADR-0007 / Lot 6). */
export function workerAllTenantsPolicy(name: string) {
  return pgPolicy(name, {
    as: "permissive",
    for: "all",
    to: "worker",
    using: sql`true`,
    withCheck: sql`true`,
  });
}

/** INSERT-only path for role `ingest` (webhooks — Lot 6). */
export function ingestInsertPolicy(name: string) {
  return pgPolicy(name, {
    as: "permissive",
    for: "insert",
    to: "ingest",
    withCheck: sql`true`,
  });
}

/**
 * ENABLE + mark FORCE RLS for the linter (call after defineSchemaTable).
 */
export function enableForceRls<T extends PgTable>(table: T): T {
  const withEnable = table as T & { enableRLS?: () => T };
  if (typeof withEnable.enableRLS === "function") {
    withEnable.enableRLS();
  }
  markForceRls(table);
  return table;
}

/**
 * Register FORCE RLS for the linter and return the table (call after .enableRLS()).
 */
export function requireForceRls<T extends PgTable>(table: T): T {
  markForceRls(table);
  return table;
}

/**
 * @returns {[schema, table]}
 */
function parseQualifiedTable(
  qualifiedTable: string,
  fn: string,
): [string, string] {
  const m = /^([a-z_][a-z0-9_]*)\.([a-z_][a-z0-9_]*)$/i.exec(qualifiedTable);
  const schema = m?.[1];
  const table = m?.[2];
  if (!schema || !table) {
    throw new Error(
      `${fn}: expected schema.table identifier, got ${qualifiedTable}`,
    );
  }
  return [schema, table];
}

/**
 * FORCE ROW LEVEL SECURITY — required so even the table owner cannot bypass.
 * Emit in migrations alongside ENABLE (linter rule, step 4).
 */
export function forceRlsSql(qualifiedTable: string): string {
  const [schema, table] = parseQualifiedTable(qualifiedTable, "forceRlsSql");
  return `ALTER TABLE "${schema}"."${table}" FORCE ROW LEVEL SECURITY;`;
}

/** ENABLE ROW LEVEL SECURITY companion for migrations / fixtures. */
export function enableRlsSql(qualifiedTable: string): string {
  const [schema, table] = parseQualifiedTable(qualifiedTable, "enableRlsSql");
  return `ALTER TABLE "${schema}"."${table}" ENABLE ROW LEVEL SECURITY;`;
}
