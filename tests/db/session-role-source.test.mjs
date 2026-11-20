import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assertSessionRoleSource,
  assertSqlIdent,
  quoteSqlIdent,
  sessionRoleSourceGrantSql,
  SessionRoleSourceConfigError,
  SqlIdentError,
} from "../../template/packages/db/src/index.ts";

test("assertSqlIdent accepts plain identifiers only", () => {
  assert.equal(assertSqlIdent("org_kind", "c"), "org_kind");
  assert.equal(quoteSqlIdent("org_id"), '"org_id"');
  assert.throws(() => assertSqlIdent("org;drop", "c"), SqlIdentError);
  assert.throws(() => assertSqlIdent('x"y', "c"), SqlIdentError);
  assert.throws(() => assertSqlIdent("1bad", "c"), SqlIdentError);
  assert.throws(() => assertSqlIdent("app.table", "c"), SqlIdentError);
});

test("assertSessionRoleSource rejects invalid kit.config idents", () => {
  assert.throws(
    () =>
      assertSessionRoleSource({
        schema: "app",
        table: "org_profile",
        column: "org;kind",
      }),
    SessionRoleSourceConfigError,
  );
  assert.throws(
    () =>
      assertSessionRoleSource({
        schema: "app",
        table: "org_profile",
        column: "org_id",
      }),
    SessionRoleSourceConfigError,
  );
  assert.deepEqual(
    assertSessionRoleSource({
      schema: "app",
      table: "org_profile",
      column: "org_kind",
    }),
    { schema: "app", table: "org_profile", column: "org_kind" },
  );
});

test("sessionRoleSourceGrantSql quotes idents and grants only org_id + column", () => {
  const sql = sessionRoleSourceGrantSql({
    schema: "app",
    table: "org_profile",
    column: "org_kind",
  });
  assert.match(sql, /GRANT SELECT \("org_id", "org_kind"\) ON TABLE "app"\."org_profile" TO auth_svc/);
  assert.match(sql, /CREATE POLICY "auth_svc_session_role_read"/);
  assert.match(sql, /FOR SELECT TO auth_svc/);
  assert.match(
    sql,
    /USING \("org_id" = nullif\(current_setting\('app\.role_lookup_org', true\), ''\)::uuid\)/,
  );
  assert.doesNotMatch(sql, /USING \(true\)/);
  assert.doesNotMatch(sql, /secret_payload|GRANT (INSERT|UPDATE|DELETE|ALL)/);
  assert.throws(
    () =>
      sessionRoleSourceGrantSql({
        schema: "app",
        table: "t;1",
        column: "org_kind",
      }),
    SessionRoleSourceConfigError,
  );
});
