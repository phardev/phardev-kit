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

/** @type {ReturnType<typeof createAuth> | null} */
let facade = null;

before(async () => {
  await syncLoginPasswords();
  facade = createTestAuth({ env: authTestEnv() });
});

after(async () => {
  if (facade) await facade.close();
  await closeDbHelpers();
});

test("session cookie: Secure HttpOnly SameSite=Lax Path=/ no Domain", () => {
  assert.ok(facade);
  const cookies = getCookies(facade.auth.options);
  const attrs = cookies.sessionToken.attributes;
  assert.equal(attrs.secure, true);
  assert.equal(attrs.httpOnly, true);
  assert.equal(attrs.sameSite, "lax");
  assert.equal(attrs.path, "/");
  assert.equal(attrs.domain, undefined);
  assert.match(cookies.sessionToken.name, /^__Secure-/);
  assert.doesNotMatch(cookies.sessionToken.name, /^__Host-/);
});
