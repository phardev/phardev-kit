import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import {
  TenantContextError,
  assertTenantContext,
  assertTenantSession,
  withTenant,
  withTenantFromSession,
} from "../../template/packages/db/src/client.ts";
import {
  AppRolesConfigError,
  configureAppRoles,
  resetAppRolesForTests,
} from "../../template/packages/db/src/roles.ts";

/** Kit fixture roles (not a packages/db default). */
const FIXTURE_ROLES = ["member", "admin", "auditor"];

before(() => {
  resetAppRolesForTests();
  configureAppRoles(FIXTURE_ROLES);
});

after(() => {
  resetAppRolesForTests();
});

test("empty or missing appRoles fails at configure (startup)", () => {
  resetAppRolesForTests();
  assert.throws(() => configureAppRoles([]), AppRolesConfigError);
  assert.throws(() => configureAppRoles(undefined), AppRolesConfigError);
  assert.throws(() => configureAppRoles(null), AppRolesConfigError);
  configureAppRoles(FIXTURE_ROLES);
});

test("malformed orgId rejected before any database query", async () => {
  let began = 0;
  const sql = {
    begin: async () => {
      began += 1;
      throw new Error("begin must not run");
    },
  };

  await assert.rejects(
    () =>
      withTenant(sql, "x'; drop table app.tenant_docs;--", "member", async () => {}),
    (err) => {
      assert.ok(err instanceof TenantContextError);
      assert.match(err.message, /valid UUID/i);
      assert.match(err.message, /before any database query/i);
      return true;
    },
  );
  assert.equal(began, 0);

  await assert.rejects(
    () => withTenant(sql, "not-a-uuid", "member", async () => {}),
    TenantContextError,
  );
  assert.equal(began, 0);

  assert.throws(() => assertTenantContext("bad", "member"), TenantContextError);
});

test("unknown role rejected before any database query", async () => {
  let began = 0;
  const sql = {
    begin: async () => {
      began += 1;
      throw new Error("begin must not run");
    },
  };
  const org = "00000000-0000-7000-8000-0000000000a1";

  await assert.rejects(
    () => withTenant(sql, org, "superuser", async () => {}),
    (err) => {
      assert.ok(err instanceof TenantContextError);
      assert.match(err.message, /role must be one of/i);
      assert.match(err.message, /auditor/i);
      assert.match(err.message, /before any database query/i);
      return true;
    },
  );
  assert.equal(began, 0);
});

test("malformed session.userId rejected before any database query", async () => {
  let began = 0;
  const sql = {
    begin: async () => {
      began += 1;
      throw new Error("begin must not run");
    },
  };
  const org = "00000000-0000-7000-8000-0000000000a1";
  const injection = "x'; drop table app.user_notes;--";

  await assert.rejects(
    () =>
      withTenantFromSession(
        sql,
        { userId: injection, orgId: org, role: "member" },
        async () => {},
      ),
    (err) => {
      assert.ok(err instanceof TenantContextError);
      assert.match(err.message, /userId must be a valid UUID/i);
      assert.match(err.message, /before any database query/i);
      return true;
    },
  );
  assert.equal(began, 0);

  await assert.rejects(
    () =>
      withTenantFromSession(
        sql,
        { userId: "not-a-uuid", orgId: org, role: "member" },
        async () => {},
      ),
    TenantContextError,
  );
  assert.equal(began, 0);

  assert.throws(
    () => assertTenantSession({ userId: injection, orgId: org, role: "member" }),
    TenantContextError,
  );
});
