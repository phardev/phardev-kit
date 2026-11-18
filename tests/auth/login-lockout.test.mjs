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

const USER = "00000000-0000-7000-8000-000000000701";
const ACC = "00000000-0000-7000-8000-000000000702";
const EMAIL = "lockout@test.local";
const PASSWORD = "LockoutPass12!";
const MAX = 3;

/** @type {ReturnType<typeof createAuth> | null} */
let facade = null;
/** @type {import("../../template/packages/auth/src/ports.ts").AuthEvent[]} */
const events = [];

before(async () => {
  await syncLoginPasswords();
  const env = authTestEnv();
  facade = createTestAuth({
    env,
    kit: { maxLoginFailures: MAX, lockoutDurationSeconds: 900 },
    events: { emit: async (e) => { events.push(e); } },
  });
  const pwdHash = await hashPassword(PASSWORD);
  await psqlAs(
    "auth",
    `
INSERT INTO auth."user" (id, name, email, email_verified)
VALUES ('${USER}', 'Lock', '${EMAIL}', true)
ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;
INSERT INTO auth.account (id, account_key, provider_key, user_id, password)
VALUES ('${ACC}', '${USER}', 'credential', '${USER}', '${pwdHash.replaceAll("'", "''")}')
ON CONFLICT (id) DO UPDATE SET password = EXCLUDED.password;
DELETE FROM auth.login_lockout WHERE email = '${EMAIL}';
`,
  );
});

after(async () => {
  if (facade) await facade.close();
  await closeDbHelpers();
});

test("N login failures lock account even with correct password", async () => {
  assert.ok(facade);
  for (let i = 0; i < MAX; i++) {
    await assert.rejects(
      () =>
        facade.auth.api.signInEmail({
          body: { email: EMAIL, password: "WrongPassword!!" },
        }),
      /invalid email or password/i,
    );
  }
  assert.ok(events.some((e) => e.type === "login_lockout"));
  await assert.rejects(
    () =>
      facade.auth.api.signInEmail({
        body: { email: EMAIL, password: PASSWORD },
      }),
    /invalid email or password/i,
  );
  const row = await psqlAs(
    "auth",
    `SELECT failure_count::text, (locked_until > now())::text FROM auth.login_lockout WHERE email = '${EMAIL}'`,
  );
  assert.match(row, new RegExp(`${MAX}`));
  assert.match(row, /t|true/i);
});
