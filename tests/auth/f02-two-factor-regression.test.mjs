import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { authTestEnv, createTestAuth } from "../helpers/auth-test-env.mjs";
import {
  closeDbHelpers,
  psqlAs,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";
import { signedSessionCookieHeader } from "../helpers/sign-session-cookie.mjs";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

resolveTestPassword();

const USER = "00000000-0000-7000-8000-000000000501";
const ORG = "00000000-0000-7000-8000-000000000502";
const MEM = "00000000-0000-7000-8000-000000000503";
const SES = "00000000-0000-7000-8000-000000000504";
const SES2 = "00000000-0000-7000-8000-000000000505";
const TOKEN = "f02-session-token";
const TOKEN2 = "f02-session-token-b";

/** @type {ReturnType<typeof createAuth> | null} */
let facade = null;
/** @type {ReturnType<typeof authTestEnv> | null} */
let env = null;

before(async () => {
  await syncLoginPasswords();
  env = authTestEnv();
  facade = createTestAuth({ env });
  await psqlAs(
    "auth",
    `
INSERT INTO auth."user" (id, name, email, email_verified, two_factor_enabled)
VALUES ('${USER}', 'F02', 'f02@test.local', true, false)
ON CONFLICT (id) DO UPDATE SET two_factor_enabled = false;
INSERT INTO auth.organization (id, name, slug)
VALUES ('${ORG}', 'F02 Org', 'f02-org')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.member (id, organization_id, user_id, role)
VALUES ('${MEM}', '${ORG}', '${USER}', 'admin')
ON CONFLICT (id) DO UPDATE SET role = 'admin';
INSERT INTO auth.session (id, expires_at, token, user_id, active_organization_id)
VALUES ('${SES}', now() + interval '1 hour', '${TOKEN}', '${USER}', '${ORG}')
ON CONFLICT (id) DO UPDATE SET
  token = EXCLUDED.token,
  two_factor_verified_at = NULL,
  active_organization_id = EXCLUDED.active_organization_id;
`,
  );
});

after(async () => {
  if (facade) await facade.close();
  await closeDbHelpers();
});

test("admin without 2FA enrollment gets no VerifiedSession", async () => {
  assert.ok(facade && env);
  const headers = await signedSessionCookieHeader(
    TOKEN,
    env.BETTER_AUTH_SECRET,
  );
  assert.equal(await facade.getVerifiedSession(headers), null);
});

test("F-02: client cannot mark twoFactorEnabled via updateUser", async () => {
  assert.ok(facade && env);
  const headers = await signedSessionCookieHeader(
    TOKEN,
    env.BETTER_AUTH_SECRET,
  );
  try {
    await facade.auth.api.updateUser({
      body: { twoFactorEnabled: true },
      headers,
    });
  } catch {
    // reject is fine — input:false may throw or strip
  }
  const flag = await psqlAs(
    "auth",
    `SELECT two_factor_enabled::text FROM auth."user" WHERE id = '${USER}'`,
  );
  assert.match(flag, /f|false/i);
  assert.equal(await facade.getVerifiedSession(headers), null);
});

test("(a) session created before 2FA activation → null for gated role", async () => {
  assert.ok(facade && env);
  await psqlAs(
    "auth",
    `
UPDATE auth."user" SET two_factor_enabled = true WHERE id = '${USER}';
UPDATE auth.session SET two_factor_verified_at = NULL WHERE id = '${SES}';
`,
  );
  const headers = await signedSessionCookieHeader(
    TOKEN,
    env.BETTER_AUTH_SECRET,
  );
  assert.equal(
    await facade.getVerifiedSession(headers),
    null,
    "enrollment without session stamp must not unlock VerifiedSession",
  );
});

test("(b) member promoted to rolesRequiring2fa → null until challenge", async () => {
  assert.ok(facade && env);
  await psqlAs(
    "auth",
    `
UPDATE auth."user" SET two_factor_enabled = true WHERE id = '${USER}';
UPDATE auth.member SET role = 'member' WHERE id = '${MEM}';
INSERT INTO auth.session (id, expires_at, token, user_id, active_organization_id, two_factor_verified_at)
VALUES ('${SES2}', now() + interval '1 hour', '${TOKEN2}', '${USER}', '${ORG}', NULL)
ON CONFLICT (id) DO UPDATE SET
  token = EXCLUDED.token,
  two_factor_verified_at = NULL;
`,
  );
  const headers = await signedSessionCookieHeader(
    TOKEN2,
    env.BETTER_AUTH_SECRET,
  );
  assert.ok(
    await facade.getVerifiedSession(headers),
    "member does not require session 2FA stamp",
  );

  await psqlAs(
    "auth",
    `UPDATE auth.member SET role = 'admin' WHERE id = '${MEM}'`,
  );
  assert.equal(
    await facade.getVerifiedSession(headers),
    null,
    "promotion to admin without challenge → null",
  );
});

test("(c) after session twoFactorVerifiedAt stamp → VerifiedSession", async () => {
  assert.ok(facade && env);
  await psqlAs(
    "auth",
    `
UPDATE auth.member SET role = 'admin' WHERE id = '${MEM}';
UPDATE auth."user" SET two_factor_enabled = true WHERE id = '${USER}';
UPDATE auth.session SET two_factor_verified_at = now() WHERE id = '${SES2}';
`,
  );
  const headers = await signedSessionCookieHeader(
    TOKEN2,
    env.BETTER_AUTH_SECRET,
  );
  const session = await facade.getVerifiedSession(headers);
  assert.ok(session);
  assert.equal(session.role, "admin");
});
