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
import { createTestSession } from "../../template/packages/core/src/engine/test-session.ts";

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

test("non-admin VerifiedSession refused before begin (#91 / 017)", async () => {
  let began = 0;
  const sql = {
    begin: async () => {
      began += 1;
      throw new Error("begin must not run");
    },
  };
  const member = createTestSession({
    userId: USER,
    orgId: ORG,
    role: "member",
  });

  await assert.rejects(
    () => withAdminRole(sql, member, async () => {}),
    (err) => {
      assert.ok(err instanceof TenantContextError);
      assert.match(err.message, /session\.role must be "admin"/);
      assert.match(err.message, /before any database query/i);
      return true;
    },
  );
  assert.equal(began, 0);
  assert.throws(() => assertAdminRoleSession(member), TenantContextError);
});

test("admin VerifiedSession passes and binds org + admin + user_id", async () => {
  /** @type {unknown[]} */
  const bound = [];
  const sql = {
    begin: async (fn) => {
      const tx = (_strings, ...values) => {
        bound.push(values[0]);
        return Promise.resolve([]);
      };
      return fn(tx);
    },
  };
  const admin = createTestSession({
    userId: USER,
    orgId: ORG,
    role: "admin",
  });

  const out = await withAdminRole(sql, admin, async () => "ok");
  assert.equal(out, "ok");
  assert.deepEqual(bound, [ORG, ADMIN_APP_ROLE, USER]);
});

test("withAdminRole requires admin in appRoles", () => {
  resetAppRolesForTests();
  configureAppRoles(["member", "auditor"]);
  const admin = createTestSession({
    userId: USER,
    orgId: ORG,
    role: "admin",
  });
  assert.throws(
    () => assertAdminRoleSession(admin),
    (err) => {
      assert.ok(err instanceof TenantContextError);
      assert.match(err.message, /appRoles/);
      return true;
    },
  );
  configureAppRoles(FIXTURE_ROLES);
});
