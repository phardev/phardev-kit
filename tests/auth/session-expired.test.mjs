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

const USER = "00000000-0000-7000-8000-000000000301";
const ORG = "00000000-0000-7000-8000-000000000302";
const MEM = "00000000-0000-7000-8000-000000000303";
const SES = "00000000-0000-7000-8000-000000000304";
const TOKEN = "expired-session-token";

/** @type {ReturnType<typeof createAuth> | null} */
let facade = null;
/** @type {ReturnType<typeof authTestEnv> | null} */
let env = null;

before(async () => {
  await syncLoginPasswords();
  env = authTestEnv();
  facade = createAuth({
    env,
    kit: { rolesRequiring2fa: [] },
  });
  await psqlAs(
    "auth",
    `
INSERT INTO auth."user" (id, name, email, email_verified)
VALUES ('${USER}', 'Exp', 'exp@test.local', true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.organization (id, name, slug)
VALUES ('${ORG}', 'Exp Org', 'exp-org')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.member (id, organization_id, user_id, role)
VALUES ('${MEM}', '${ORG}', '${USER}', 'member')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.session (id, expires_at, token, user_id, active_organization_id)
VALUES ('${SES}', now() - interval '1 minute', '${TOKEN}', '${USER}', '${ORG}')
ON CONFLICT (id) DO NOTHING;
`,
  );
});

after(async () => {
  if (facade) await facade.close();
  await closeDbHelpers();
});

test("expired session does not yield VerifiedSession", async () => {
  assert.ok(facade && env);
  const headers = await signedSessionCookieHeader(
    TOKEN,
    env.BETTER_AUTH_SECRET,
  );
  const session = await facade.getVerifiedSession(headers);
  assert.equal(session, null);
});
