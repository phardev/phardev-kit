import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import {
  ADMIN_APP_ROLE,
  TenantContextError,
  assertAdminRoleSession,
  assertTenantContext,
  assertTenantSession,
  withAdminRole,
  withTenant,
  withTenantFromSession,
} from "../../template/packages/db/src/client.ts";
import {
  configureAppRoles,
  resetAppRolesForTests,
} from "../../template/packages/db/src/roles.ts";

const FIXTURE_ROLES = ["member", "admin", "auditor"];
const ORG = "00000000-0000-7000-8000-0000000000a1";
const USER = "00000000-0000-7000-8000-000000000001";

before(() => {
  resetAppRolesForTests();
  configureAppRoles(FIXTURE_ROLES);
});

after(() => {
  resetAppRolesForTests();
});

test("ADMIN_APP_ROLE is the reserved literal admin", () => {
  assert.equal(ADMIN_APP_ROLE, "admin");
});

test("withTenant rejects role admin before begin (#91 / 017)", async () => {
  let began = 0;
  const sql = {
    begin: async () => {
      began += 1;
      throw new Error("begin must not run");
    },
  };

  await assert.rejects(
    () => withTenant(sql, ORG, "admin", async () => {}),
    (err) => {
      assert.ok(err instanceof TenantContextError);
      assert.match(err.message, /reserved/i);
      assert.match(err.message, /withAdminRole/);
      assert.match(err.message, /before any database query/i);
      return true;
    },
  );
  assert.equal(began, 0);
  assert.throws(() => assertTenantContext(ORG, "admin"), TenantContextError);
});

test("withTenantFromSession rejects role admin before begin (#91 / 017)", async () => {
  let began = 0;
  const sql = {
    begin: async () => {
      began += 1;
      throw new Error("begin must not run");
    },
  };

  await assert.rejects(
    () =>
      withTenantFromSession(
        sql,
        { orgId: ORG, userId: USER, role: "admin" },
        async () => {},
      ),
    TenantContextError,
  );
  assert.equal(began, 0);
  assert.throws(
    () => assertTenantSession({ orgId: ORG, userId: USER, role: "admin" }),
    TenantContextError,
  );
});

test("withAdminRole validates org/user and requires admin in appRoles", async () => {
  let began = 0;
  const sql = {
    begin: async () => {
      began += 1;
      throw new Error("begin must not run");
    },
  };

  await assert.rejects(
    () =>
      withAdminRole(sql, { orgId: "not-a-uuid", userId: USER }, async () => {}),
    TenantContextError,
  );
  await assert.rejects(
    () =>
      withAdminRole(sql, { orgId: ORG, userId: "bad" }, async () => {}),
    TenantContextError,
  );
  assert.equal(began, 0);

  resetAppRolesForTests();
  configureAppRoles(["member", "auditor"]);
  assert.throws(
    () => assertAdminRoleSession({ orgId: ORG, userId: USER }),
    (err) => {
      assert.ok(err instanceof TenantContextError);
      assert.match(err.message, /appRoles/);
      return true;
    },
  );
  configureAppRoles(FIXTURE_ROLES);
});

test("withAdminRole binds org + admin role + user_id in one begin", async () => {
  /** @type {{ values: unknown[] }[]} */
  const calls = [];
  const sql = {
    begin: async (fn) => {
      const tx = (strings, ...values) => {
        calls.push({ values: [...values] });
        void strings;
        return Promise.resolve([]);
      };
      return fn(tx);
    },
  };

  const out = await withAdminRole(
    sql,
    { orgId: ORG, userId: USER },
    async () => "ok",
  );
  assert.equal(out, "ok");
  assert.deepEqual(
    calls.map((c) => c.values[0]),
    [ORG, ADMIN_APP_ROLE, USER],
  );
});

test("configure without admin still allows non-admin withTenant", () => {
  resetAppRolesForTests();
  configureAppRoles(["member"]);
  assert.doesNotThrow(() => assertTenantContext(ORG, "member"));
  assert.throws(() => assertTenantContext(ORG, "admin"), TenantContextError);
  assert.throws(
    () => assertAdminRoleSession({ orgId: ORG, userId: USER }),
    TenantContextError,
  );
  configureAppRoles(FIXTURE_ROLES);
});
