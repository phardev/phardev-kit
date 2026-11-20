import assert from "node:assert/strict";
import { test } from "node:test";
import { SessionRoleSourceConfigError } from "../../template/packages/db/src/index.ts";
import { authTestEnv, createTestAuth } from "../helpers/auth-test-env.mjs";

test("invalid sessionRoleSource ident fails at createAuth startup", () => {
  const env = authTestEnv();
  assert.throws(
    () =>
      createTestAuth({
        env,
        kit: {
          sessionRoleSource: {
            schema: "app",
            table: "org_profile",
            column: "org;drop",
          },
        },
      }),
    (err) => {
      assert.ok(err instanceof SessionRoleSourceConfigError);
      assert.match(err.message, /invalid SQL identifier/);
      return true;
    },
  );
});

test("resolveSessionRole without sessionRoleSource fails at startup", () => {
  const env = authTestEnv();
  assert.throws(
    () =>
      createTestAuth({
        env,
        kit: {
          resolveSessionRole: async () => "admin",
        },
      }),
    SessionRoleSourceConfigError,
  );
});
