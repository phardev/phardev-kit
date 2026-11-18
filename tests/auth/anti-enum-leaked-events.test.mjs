import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { hashPassword } from "better-auth/crypto";
import { authTestEnv, createTestAuth } from "../helpers/auth-test-env.mjs";
import {
  closeDbHelpers,
  psqlAs,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

resolveTestPassword();

const USER = "00000000-0000-7000-8000-000000000801";
const ACC = "00000000-0000-7000-8000-000000000802";
const EMAIL = "enum@test.local";
const PASSWORD = "EnumSafePass12!";

/** @type {ReturnType<typeof createAuth> | null} */
let facade = null;
/** @type {{to:string,subject:string,text:string}[]} */
const mails = [];
/** @type {import("../../template/packages/auth/src/ports.ts").AuthEvent[]} */
const events = [];
const leaked = new Set(["PasswordLeak99!!"]);

before(async () => {
  await syncLoginPasswords();
  const env = authTestEnv();
  facade = createTestAuth({
    env,
    kit: { allowPublicSignUp: true },
    email: { send: async (m) => { mails.push(m); } },
    events: { emit: async (e) => { events.push(e); } },
    leakedPasswords: {
      isLeaked: async (p) => leaked.has(p),
    },
  });
  const pwdHash = await hashPassword(PASSWORD);
  await psqlAs(
    "auth",
    `
INSERT INTO auth."user" (id, name, email, email_verified)
VALUES ('${USER}', 'Enum', '${EMAIL}', true)
ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;
INSERT INTO auth.account (id, account_key, provider_key, user_id, password)
VALUES ('${ACC}', '${USER}', 'credential', '${USER}', '${pwdHash.replaceAll("'", "''")}')
ON CONFLICT (id) DO UPDATE SET password = EXCLUDED.password;
`,
  );
});

after(async () => {
  if (facade) await facade.close();
  await closeDbHelpers();
});

test("password reset response identical for known and unknown email", async () => {
  assert.ok(facade);
  mails.length = 0;
  const known = await facade.auth.api.requestPasswordReset({
    body: { email: EMAIL, redirectTo: "https://app.test.local/reset" },
  });
  const unknown = await facade.auth.api.requestPasswordReset({
    body: {
      email: "nobody-enum@test.local",
      redirectTo: "https://app.test.local/reset",
    },
  });
  assert.deepEqual(known, unknown);
  assert.equal(mails.length, 1);
  assert.equal(mails[0]?.to, EMAIL);
  assert.ok(events.some((e) => e.type === "password_reset_requested"));
});

test("sign-in error identical for unknown email vs wrong password", async () => {
  assert.ok(facade);
  const errUnknown = await facade.auth.api
    .signInEmail({ body: { email: "nope@test.local", password: PASSWORD } })
    .then(
      () => null,
      (e) => (e instanceof Error ? e.message : String(e)),
    );
  const errWrong = await facade.auth.api
    .signInEmail({ body: { email: EMAIL, password: "WrongPassword!!" } })
    .then(
      () => null,
      (e) => (e instanceof Error ? e.message : String(e)),
    );
  assert.ok(errUnknown && errWrong);
  assert.equal(errUnknown, errWrong);
});

test("leaked password rejected on sign-up", async () => {
  assert.ok(facade);
  await assert.rejects(
    () =>
      facade.auth.api.signUpEmail({
        body: {
          email: "leaked-user@test.local",
          password: "PasswordLeak99!!",
          name: "Leak",
        },
      }),
    /compromised|PASSWORD_COMPROMISED/i,
  );
});
