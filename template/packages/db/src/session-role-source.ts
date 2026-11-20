/**
 * Session role source (kit.config) — least-privilege SELECT for auth_svc.
 * Key column is always org_id. (KIT-0006 / resolveSessionRole)
 */
import { assertSqlIdent, quoteSqlIdent, SqlIdentError } from "./sql-ident.ts";

export type SessionRoleSource = {
  schema: string;
  table: string;
  /** Role value column (not org_id). */
  column: string;
};

/** GUC set in the read transaction before SELECT (FORCE RLS). */
export const ROLE_LOOKUP_ORG_GUC = "app.role_lookup_org";

export class SessionRoleSourceConfigError extends Error {
  readonly code = "SESSION_ROLE_SOURCE_CONFIG";
  constructor(message: string) {
    super(message);
    this.name = "SessionRoleSourceConfigError";
  }
}

/** Validate kit.config sessionRoleSource at startup. */
export function assertSessionRoleSource(
  source: SessionRoleSource | undefined | null,
): SessionRoleSource {
  if (source == null) {
    throw new SessionRoleSourceConfigError(
      "sessionRoleSource is required when resolveSessionRole is set",
    );
  }
  try {
    const schema = assertSqlIdent(source.schema, "sessionRoleSource.schema");
    const table = assertSqlIdent(source.table, "sessionRoleSource.table");
    const column = assertSqlIdent(source.column, "sessionRoleSource.column");
    if (column.toLowerCase() === "org_id") {
      throw new SessionRoleSourceConfigError(
        "sessionRoleSource.column must be the role value column, not org_id",
      );
    }
    return { schema, table, column };
  } catch (err) {
    if (err instanceof SqlIdentError) {
      throw new SessionRoleSourceConfigError(err.message);
    }
    throw err;
  }
}

/**
 * GRANT SELECT (org_id, column) + USAGE + SELECT policy for auth_svc.
 * Policy binds org_id to set_config(app.role_lookup_org) — not USING (true).
 * Runtime: AUTH_DATABASE_URL → auth_svc (NOBYPASSRLS).
 */
export function sessionRoleSourceGrantSql(source: SessionRoleSource): string {
  const s = assertSessionRoleSource(source);
  const sch = quoteSqlIdent(s.schema, "schema");
  const tbl = quoteSqlIdent(s.table, "table");
  const col = quoteSqlIdent(s.column, "column");
  const org = quoteSqlIdent("org_id", "org_id");
  const qualified = `${sch}.${tbl}`;
  const policy = "auth_svc_session_role_read";
  const guc = ROLE_LOOKUP_ORG_GUC;
  return [
    `-- sessionRoleSource grants for auth_svc (NOBYPASSRLS)`,
    `GRANT USAGE ON SCHEMA ${sch} TO auth_svc;`,
    `GRANT SELECT (${org}, ${col}) ON TABLE ${qualified} TO auth_svc;`,
    `-- Required when table has FORCE ROW LEVEL SECURITY`,
    `DROP POLICY IF EXISTS ${quoteSqlIdent(policy, "policy")} ON ${qualified};`,
    `CREATE POLICY ${quoteSqlIdent(policy, "policy")} ON ${qualified}`,
    `  AS PERMISSIVE FOR SELECT TO auth_svc`,
    `  USING (${org} = nullif(current_setting('${guc}', true), '')::uuid);`,
  ].join("\n");
}
