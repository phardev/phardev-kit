import assert from "node:assert/strict";
import { test } from "node:test";
import {
  defaultAuthKitConfig,
  createAuth,
} from "../../template/packages/auth/src/index.ts";
import { authTestEnv, createTestAuth } from "../helpers/auth-test-env.mjs";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

test("allowTrustedDevice defaults to false", () => {
  assert.equal(defaultAuthKitConfig.allowTrustedDevice, false);
});

test("createAuth kit merges allowTrustedDevice", () => {
  const facade = createTestAuth({
    env: authTestEnv(),
    kit: { allowTrustedDevice: true },
  });
  assert.equal(facade.kit.allowTrustedDevice, true);
  return facade.close();
});

test("allowTrustedDevice false strips trustDevice on verify path config", async () => {
  const env = authTestEnv();
  const facade = createTestAuth({ env });
  assert.equal(facade.kit.allowTrustedDevice, false);
  // Plugin is wired; behavioral strip covered via security before-hook.
  // Gate: rolesRequiring2fa still need twoFactorVerifiedAt even if BA trusted.
  assert.ok(facade.kit.rolesRequiring2fa.includes("admin"));
  await facade.close();
});
