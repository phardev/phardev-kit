import {
  assertSessionRoleSource,
  type SessionRoleSource,
  quoteSqlIdent,
} from "@repo/db";
import type { AuthDb } from "./create-auth-db.ts";

/**
 * SELECT role column WHERE org_id = $1 as auth_svc (AUTH_DATABASE_URL).
 * Identifiers from validated sessionRoleSource only.
 */
export function createReadRoleColumn(
  authDb: AuthDb,
  source: SessionRoleSource,
): (orgId: string) => Promise<string | null> {
  const s = assertSessionRoleSource(source);
  const sch = quoteSqlIdent(s.schema, "schema");
  const tbl = quoteSqlIdent(s.table, "table");
  const col = quoteSqlIdent(s.column, "column");
  const orgCol = quoteSqlIdent("org_id", "org_id");
  const sqlText = `SELECT ${col}::text AS role_value FROM ${sch}.${tbl} WHERE ${orgCol} = $1::uuid LIMIT 1`;

  return async (orgId: string) => {
    const rows = await authDb.client.unsafe(sqlText, [orgId]);
    const value = rows[0]?.role_value;
    if (value == null) return null;
    return String(value);
  };
}
