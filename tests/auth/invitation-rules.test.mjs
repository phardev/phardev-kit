import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import {
  DEFAULT_INVITATION_EXPIRES_SECONDS,
} from "../../template/packages/auth/src/index.ts";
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

const OWNER = "00000000-0000-7000-8000-000000000601";
const INVITEE = "00000000-0000-7000-8000-000000000602";
const OTHER = "00000000-0000-7000-8000-000000000603";
const ORG = "00000000-0000-7000-8000-000000000604";
const INV = "00000000-0000-7000-8000-000000000605";
const INV_EXP = "00000000-0000-7000-8000-000000000606";
const SES_INV = "00000000-0000-7000-8000-000000000607";
const SES_OTH = "00000000-0000-7000-8000-000000000608";
const TOK_INV = "invitee-session-token";
const TOK_OTH = "other-session-token";

/** @type {ReturnType<typeof createAuth> | null} */
let facade = null;
/** @type {ReturnType<typeof authTestEnv> | null} */
let env = null;

before(async () => {
  await syncLoginPasswords();
  env = authTestEnv();
  facade = createTestAuth({ env, kit: { rolesRequiring2fa: [] } });
  await psqlAs(
    "auth",
    `
INSERT INTO auth."user" (id, name, email, email_verified)
VALUES
  ('${OWNER}', 'Owner', 'owner@test.local', true),
  ('${INVITEE}', 'Invitee', 'invitee@test.local', true),
  ('${OTHER}', 'Other', 'other@test.local', true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.organization (id, name, slug)
VALUES ('${ORG}', 'Inv Org', 'inv-org')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.member (id, organization_id, user_id, role)
VALUES ('00000000-0000-7000-8000-000000000609', '${ORG}', '${OWNER}', 'owner')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.invitation (id, organization_id, email, role, status, expires_at, inviter_id)
VALUES
  ('${INV}', '${ORG}', 'invitee@test.local', 'member', 'pending', now() + interval '2 days', '${OWNER}'),
  ('${INV_EXP}', '${ORG}', 'invitee@test.local', 'member', 'pending', now() - interval '1 hour', '${OWNER}')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  email = EXCLUDED.email,
  expires_at = EXCLUDED.expires_at;
DELETE FROM auth.member WHERE user_id = '${INVITEE}' AND organization_id = '${ORG}';
INSERT INTO auth.session (id, expires_at, token, user_id, active_organization_id)
VALUES
  ('${SES_INV}', now() + interval '1 hour', '${TOK_INV}', '${INVITEE}', null),
  ('${SES_OTH}', now() + interval '1 hour', '${TOK_OTH}', '${OTHER}', null)
ON CONFLICT (id) DO NOTHING;
`,
  );
});

after(async () => {
  if (facade) await facade.close();
  await closeDbHelpers();
});

test("invitation expiry default is 48h", () => {
  assert.ok(facade);
  assert.equal(
    facade.kit.invitationExpiresSeconds,
    DEFAULT_INVITATION_EXPIRES_SECONDS,
  );
});

test("wrong email cannot accept invitation", async () => {
  assert.ok(facade && env);
  const headers = await signedSessionCookieHeader(
    TOK_OTH,
    env.BETTER_AUTH_SECRET,
  );
  await assert.rejects(
    () =>
      facade.auth.api.acceptInvitation({
        body: { invitationId: INV },
        headers,
      }),
    (err) => {
      const msg = err instanceof Error ? err.message : String(err);
      return /recipient|forbidden|not the recipient|invitation not found/i.test(
        msg,
      );
    },
  );
});

test("expired invitation is refused", async () => {
  assert.ok(facade && env);
  const headers = await signedSessionCookieHeader(
    TOK_INV,
    env.BETTER_AUTH_SECRET,
  );
  await assert.rejects(
    () =>
      facade.auth.api.acceptInvitation({
        body: { invitationId: INV_EXP },
        headers,
      }),
    /not found|expired|invitation/i,
  );
});

test("invitation is single-use", async () => {
  assert.ok(facade && env);
  const headers = await signedSessionCookieHeader(
    TOK_INV,
    env.BETTER_AUTH_SECRET,
  );
  await facade.auth.api.acceptInvitation({
    body: { invitationId: INV },
    headers,
  });
  await assert.rejects(
    () =>
      facade.auth.api.acceptInvitation({
        body: { invitationId: INV },
        headers,
      }),
    /not found|invitation/i,
  );
});
