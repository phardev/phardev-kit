import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createAuth } from "../../template/packages/auth/src/index.ts";
import { authTestEnv } from "../helpers/auth-test-env.mjs";
import {
  closeDbHelpers,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";

resolveTestPassword();

/** @type {ReturnType<typeof createAuth> | null} */
let closed = null;
/** @type {ReturnType<typeof createAuth> | null} */
let open = null;

before(async () => {
  await syncLoginPasswords();
  closed = createAuth({ env: authTestEnv() });
  open = createAuth({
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
