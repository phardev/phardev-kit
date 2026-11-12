import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import { organization } from "./schemas/auth-organization.ts";

/**
 * Tenant table = column named org_id OR any FK to auth.organization
 * (organization_id, tenant_id, …) — issue #24 / ADR-0007.
 *
 * Schema `auth` is excluded: Better Auth tables (member, invitation, …)
 * reference organization but use auth_svc isolation, not app RLS.
 */
export function isTenantTable(table: PgTable): boolean {
  const cfg = getTableConfig(table);
  if (cfg.schema === "auth") return false;
  if (cfg.columns.some((c) => c.name === "org_id")) return true;
  for (const fk of cfg.foreignKeys) {
    const ref = fk.reference();
    if (ref.foreignTable === organization) return true;
  }
  return false;
}
