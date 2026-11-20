import {
  assertSessionRoleSource,
  type SessionRoleSource,
} from "@repo/db";
import type { AuthDb } from "./create-auth-db.ts";

/**
 * SELECT role column WHERE org_id = $orgId as auth_svc (AUTH_DATABASE_URL).
 * Identifiers via postgres.js Identifier helper (no unsafe).
 * Transaction sets app.role_lookup_org for FORCE RLS policy.
 */
export function createReadRoleColumn(
  authDb: AuthDb,
  source: SessionRoleSource,
): (orgId: string) => Promise<string | null> {
  const s = assertSessionRoleSource(source);
  const { schema, table, column } = s;
  const sql = authDb.client;

  return async (orgId: string) => {
    const rows = await sql.begin(async (tx) => {
      await tx`select set_config('app.role_lookup_org', ${orgId}, true)`;
      return tx`
        SELECT ${tx(column)}::text AS role_value
        FROM ${tx(schema)}.${tx(table)}
        WHERE ${tx("org_id")} = ${orgId}::uuid
        LIMIT 1
      `;
    });
    const value = rows[0]?.role_value;
    if (value == null) return null;
    return String(value);
  };
}
