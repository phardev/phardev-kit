import assert from "node:assert/strict";
import { after, before, test } from "node:test";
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
let closed = null;
/** @type {ReturnType<typeof createAuth> | null} */
let open = null;

before(async () => {
  await syncLoginPasswords();
  closed = createTestAuth({ env: authTestEnv() });
  open = createTestAuth({
    env: authTestEnv(),
    kit: { allowPublicSignUp: true },
  });
});

after(async () => {
  if (closed) await closed.close();
  if (open) await open.close();
  await closeDbHelpers();
});

test("public sign-up is closed by default", () => {
  assert.ok(closed);
  assert.equal(closed.kit.allowPublicSignUp, false);
  assert.equal(closed.auth.options.emailAndPassword?.disableSignUp, true);
});

test("auth.allowPublicSignUp true opens sign-up", () => {
  assert.ok(open);
  assert.equal(open.kit.allowPublicSignUp, true);
  assert.equal(open.auth.options.emailAndPassword?.disableSignUp, false);
});
