/**
 * Real web-boot path: must not call configureAppRoles in the test.
 * instrumentation → bootWebAppRoles → bootAppRoles → getAppRoles usable.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  AppRolesConfigError,
  getAppRoles,
  resetAppRolesForTests,
} from "../../template/packages/db/src/roles.ts";
import { bootWebAppRoles } from "../../template/apps/web/src/boot-app-roles.ts";

const templateRoot = join(
  fileURLToPath(new URL("../..", import.meta.url)),
  "template",
);

afterEach(() => {
  resetAppRolesForTests();
});

test("getAppRoles fails before web boot (no configureAppRoles in test)", () => {
  assert.throws(() => getAppRoles(), AppRolesConfigError);
  assert.throws(() => getAppRoles(), /appRoles not configured/);
});

test("bootWebAppRoles makes getAppRoles usable without configureAppRoles in test", () => {
  bootWebAppRoles(["member", "admin"]);
  assert.deepEqual([...getAppRoles()], ["member", "admin"]);
});

test("instrumentation register path calls bootWebAppRoles with kitConfig.appRoles", () => {
  const src = readFileSync(
    join(templateRoot, "apps/web/src/instrumentation.ts"),
    "utf8",
  );
  assert.match(src, /bootWebAppRoles/);
  assert.match(src, /kitConfig\.appRoles/);
  assert.match(src, /NEXT_RUNTIME === "edge"/);
});
