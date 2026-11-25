/**
 * Real web-boot path: call instrumentation.register() only.
 * Must not call configureAppRoles or bootWebAppRoles in the test.
 */
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { afterEach, before, test } from "node:test";
import {
  AppRolesConfigError,
  getAppRoles,
  isAppRole,
  resetAppRolesForTests,
} from "../../template/packages/db/src/roles.ts";
import { ensureTemplateKitConfig } from "../helpers/web-server.mjs";

function applyMinimalWebEnv() {
  delete process.env.NEXT_RUNTIME;
  Object.assign(process.env, {
    BETTER_AUTH_SECRET: randomBytes(32).toString("base64url"),
    BETTER_AUTH_URL: "https://auth.test.local",
    BETTER_AUTH_TRUSTED_ORIGINS: "https://app.test.local",
    AUTH_DATABASE_URL: "postgres://auth@127.0.0.1:54329/db",
    AUTH_FIELD_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
    DATABASE_URL: "postgres://app@127.0.0.1:54329/db",
    WEB_APP_URL: "https://app.test.local",
  });
}

before(() => {
  ensureTemplateKitConfig();
});

afterEach(() => {
  resetAppRolesForTests();
});

test("getAppRoles fails before register (no configureAppRoles in test)", () => {
  assert.throws(() => getAppRoles(), AppRolesConfigError);
});

test("register() boots kitConfig.appRoles without configureAppRoles or bootWebAppRoles in test", async () => {
  applyMinimalWebEnv();
  assert.throws(() => getAppRoles(), AppRolesConfigError);

  const { register } = await import(
    "../../template/apps/web/src/instrumentation.ts"
  );
  await register();

  assert.ok(isAppRole("member"));
  assert.ok(isAppRole("admin"));
  assert.deepEqual([...getAppRoles()], ["member", "admin"]);
});
