import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { getCookies } from "better-auth/cookies";
import { authTestEnv, createTestAuth } from "../helpers/auth-test-env.mjs";
import {
  closeDbHelpers,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";
import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();
resolveTestPassword();

/** @type {ReturnType<typeof createTestAuth> | null} */
let facade = null;

before(async () => {
  await syncLoginPasswords();
  const env = { ...authTestEnv(), AUTH_COOKIE_SECURE: "0" };
  facade = createTestAuth({ env });
});

after(async () => {
  if (facade) await facade.close();
  await closeDbHelpers();
});

test("AUTH_COOKIE_SECURE=0 disables Secure cookies for localhost e2e", () => {
  assert.ok(facade);
  const cookies = getCookies(facade.auth.options);
  assert.equal(cookies.sessionToken.attributes.secure, false);
  assert.doesNotMatch(cookies.sessionToken.name, /^__Secure-/);
});
