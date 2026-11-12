import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createAuth } from "../../template/packages/auth/src/index.ts";
import { authTestEnv } from "../helpers/auth-test-env.mjs";
import {
  closeDbHelpers,
  psqlAs,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";
import { signedSessionCookieHeader } from "../helpers/sign-session-cookie.mjs";

resolveTestPassword();

const USER = "00000000-0000-7000-8000-000000000501";
const ORG = "00000000-0000-7000-8000-000000000502";
const MEM = "00000000-0000-7000-8000-000000000503";
const SES = "00000000-0000-7000-8000-000000000504";
const TOKEN = "f02-session-token";

/** @type {ReturnType<typeof createAuth> | null} */
let facade = null;
/** @type {ReturnType<typeof authTestEnv> | null} */
let env = null;

before(async () => {
  await syncLoginPasswords();
  env = authTestEnv();
  facade = createAuth({ env });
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
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.session (id, expires_at, token, user_id, active_organization_id)
VALUES ('${SES}', now() + interval '1 hour', '${TOKEN}', '${USER}', '${ORG}')
ON CONFLICT (id) DO UPDATE SET token = EXCLUDED.token;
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
  assert.equal(
    await facade.getVerifiedSession(headers),
    null,
    "client mutation must not unlock VerifiedSession",
  );
});

test("after server-side 2FA enrollment flag, VerifiedSession is produced", async () => {
  assert.ok(facade && env);
  await psqlAs(
    "auth",
    `UPDATE auth."user" SET two_factor_enabled = true WHERE id = '${USER}'`,
  );
  const headers = await signedSessionCookieHeader(
    TOKEN,
    env.BETTER_AUTH_SECRET,
  );
  const session = await facade.getVerifiedSession(headers);
  assert.ok(session);
  assert.equal(session.role, "admin");
});
