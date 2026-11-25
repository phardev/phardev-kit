import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { hashPassword } from "better-auth/crypto";
import postgres from "postgres";
import {
  purgeStaleLoginLockouts,
  subjectFingerprint,
} from "../../template/packages/auth/src/index.ts";
import {
  clearLoginFailures,
  recordLoginFailure,
} from "../../template/packages/auth/src/login-lockout.ts";
import { authTestEnv, createTestAuth } from "../helpers/auth-test-env.mjs";
import {
  closeDbHelpers,
  psqlAs,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";

import { useFileDatabase } from "../helpers/file-db.mjs";

/** Async barrier — all N callers resume together. */
function createBarrier(n) {
  let count = 0;
  /** @type {(() => void)[]} */
  const waiting = [];
  return function arrive() {
    return new Promise((resolve) => {
      count += 1;
      waiting.push(resolve);
      if (count === n) {
        for (const resume of waiting.splice(0)) resume();
      }
    });
  };
}

useFileDatabase();

resolveTestPassword();

const USER = "00000000-0000-7000-8000-000000000701";
const ACC = "00000000-0000-7000-8000-000000000702";
const EMAIL = "lockout@test.local";
const PASSWORD = "LockoutPass12!";
const MAX = 3;

/** @type {ReturnType<typeof createTestAuth> | null} */
let facade = null;
/** @type {ReturnType<typeof authTestEnv> | null} */
let env = null;
/** @type {import("../../template/packages/auth/src/ports.ts").AuthEvent[]} */
const events = [];

before(async () => {
  await syncLoginPasswords();
  env = authTestEnv();
  facade = createTestAuth({
    env,
    kit: { maxLoginFailures: MAX, lockoutDurationSeconds: 900 },
    events: {
      emit: async (e) => {
        events.push(e);
      },
    },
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
DELETE FROM auth.login_lockout;
`,
  );
});

after(async () => {
  if (facade) await facade.close();
  await closeDbHelpers();
});

test("N login failures lock account even with correct password", async () => {
  assert.ok(facade && env);
  events.length = 0;
  await psqlAs("auth", "DELETE FROM auth.login_lockout");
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
  const fp = subjectFingerprint(env.BETTER_AUTH_SECRET, EMAIL);
  const row = await psqlAs(
    "auth",
    `SELECT failure_count::text, (locked_until > now())::text FROM auth.login_lockout WHERE subject_fingerprint = '${fp}'`,
  );
  assert.match(row, new RegExp(`${MAX}`));
  assert.match(row, /t|true/i);
});

test("login_lockout stores fingerprint only — no plaintext email column/value", async () => {
  assert.ok(facade && env);
  await psqlAs("auth", "DELETE FROM auth.login_lockout");
  await recordLoginFailure(
    {
      authDb: facade.authDb,
      kit: facade.kit,
      subjectHmacKey: env.BETTER_AUTH_SECRET,
    },
    EMAIL,
  );
  const cols = await psqlAs(
    "auth",
    `SELECT column_name FROM information_schema.columns
     WHERE table_schema = 'auth' AND table_name = 'login_lockout'
     ORDER BY ordinal_position`,
  );
  assert.doesNotMatch(cols, /\bemail\b/);
  assert.match(cols, /subject_fingerprint/);
  const leak = await psqlAs(
    "auth",
    `SELECT count(*)::text FROM auth.login_lockout WHERE subject_fingerprint = '${EMAIL}'`,
  );
  assert.match(leak, /^0\b/);
});

test("two connections + barrier: concurrent UPSERT → failure_count === 2", async () => {
  assert.ok(facade && env);
  await psqlAs("auth", "DELETE FROM auth.login_lockout");
  const c1 = postgres(env.AUTH_DATABASE_URL, { max: 1 });
  const c2 = postgres(env.AUTH_DATABASE_URL, { max: 1 });
  const arrive = createBarrier(2);
  const kit = { ...facade.kit, maxLoginFailures: 10 };
  const key = env.BETTER_AUTH_SECRET;
  try {
    await Promise.all([
      (async () => {
        await arrive();
        await recordLoginFailure(
          { authDb: { client: c1 }, kit, subjectHmacKey: key },
          EMAIL,
        );
      })(),
      (async () => {
        await arrive();
        await recordLoginFailure(
          { authDb: { client: c2 }, kit, subjectHmacKey: key },
          EMAIL,
        );
      })(),
    ]);
  } finally {
    await Promise.all([
      c1.end({ timeout: 5 }),
      c2.end({ timeout: 5 }),
    ]);
  }
  const fp = subjectFingerprint(env.BETTER_AUTH_SECRET, EMAIL);
  const row = await psqlAs(
    "auth",
    `SELECT failure_count::text FROM auth.login_lockout WHERE subject_fingerprint = '${fp}'`,
  );
  assert.equal(row.trim(), "2");
});

test("purgeStaleLoginLockouts removes expired unlocked rows", async () => {
  assert.ok(facade && env);
  await psqlAs("auth", "DELETE FROM auth.login_lockout");
  const deps = {
    authDb: facade.authDb,
    kit: { ...facade.kit, lockoutDurationSeconds: 60 },
    subjectHmacKey: env.BETTER_AUTH_SECRET,
  };
  await recordLoginFailure(deps, "stale-purge@test.local");
  await clearLoginFailures(deps, EMAIL);
  await psqlAs(
    "auth",
    `UPDATE auth.login_lockout SET updated_at = now() - interval '2 hours', locked_until = NULL`,
  );
  const n = await purgeStaleLoginLockouts(deps);
  assert.ok(n >= 1);
  const left = await psqlAs("auth", "SELECT count(*)::text FROM auth.login_lockout");
  assert.match(left, /^0\b/);
});
