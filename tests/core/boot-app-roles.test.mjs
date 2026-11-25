import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  AppRolesConfigError,
  getAppRoles,
  resetAppRolesForTests,
} from "../../template/packages/db/src/roles.ts";
import { bootAppRoles } from "../../template/packages/core/src/engine/boot-app-roles.ts";

afterEach(() => {
  resetAppRolesForTests();
});

test("bootAppRoles configures roles for getAppRoles", () => {
  assert.throws(() => getAppRoles(), AppRolesConfigError);
  bootAppRoles(["member", "admin"]);
  assert.deepEqual([...getAppRoles()], ["member", "admin"]);
});

test("bootAppRoles rejects empty list", () => {
  assert.throws(() => bootAppRoles([]), AppRolesConfigError);
});

test("double bootAppRoles does not throw (idempotent overwrite)", () => {
  bootAppRoles(["member", "admin"]);
  bootAppRoles(["member", "admin"]);
  assert.deepEqual([...getAppRoles()], ["member", "admin"]);
  bootAppRoles(["member", "admin", "auditor"]);
  assert.deepEqual([...getAppRoles()], ["member", "admin", "auditor"]);
});
