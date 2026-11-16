import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { hashPassword, symmetricEncrypt } from "better-auth/crypto";
import {
  encryptBackupCodes,
} from "../../template/packages/auth/src/index.ts";
import { authTestEnv, createTestAuth } from "../helpers/auth-test-env.mjs";
import { headersWithCookies } from "../helpers/auth-cookies.mjs";
import {
  closeDbHelpers,
  psqlAs,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";
import { totpCode } from "../helpers/totp.mjs";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

resolveTestPassword();

const USER = "00000000-0000-7000-8000-000000000601";
const ORG = "00000000-0000-7000-8000-000000000602";
const MEM = "00000000-0000-7000-8000-000000000603";
const ACC = "00000000-0000-7000-8000-000000000604";
const TF = "00000000-0000-7000-8000-000000000605";
const EMAIL = "f02-login@test.local";
const PASSWORD = "CorrectHorseBattery!";
const TOTP_SECRET = "phardev-f02-totp-secret-32b!!";
const BACKUP = "aaaaa-bbbbb";

/** @type {ReturnType<typeof createAuth> | null} */
let facade = null;
/** @type {ReturnType<typeof authTestEnv> | null} */
let env = null;

before(async () => {
  await syncLoginPasswords();
  env = authTestEnv();
  facade = createTestAuth({ env });
  const pwdHash = await hashPassword(PASSWORD);
  const encTotp = await symmetricEncrypt({
    key: env.BETTER_AUTH_SECRET,
    data: TOTP_SECRET,
  });
  const encBackup = await encryptBackupCodes(
    env.AUTH_FIELD_ENCRYPTION_KEY,
    JSON.stringify([BACKUP]),
    USER,
  );
  await psqlAs(
    "auth",
    `
INSERT INTO auth."user" (id, name, email, email_verified, two_factor_enabled)
VALUES ('${USER}', 'F02L', '${EMAIL}', true, true)
ON CONFLICT (id) DO UPDATE SET two_factor_enabled = true, email = EXCLUDED.email;
INSERT INTO auth.organization (id, name, slug)
VALUES ('${ORG}', 'F02L Org', 'f02l-org')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.member (id, organization_id, user_id, role)
VALUES ('${MEM}', '${ORG}', '${USER}', 'admin')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.account (id, account_key, provider_key, user_id, password)
VALUES ('${ACC}', '${USER}', 'credential', '${USER}', '${pwdHash.replaceAll("'", "''")}')
ON CONFLICT (id) DO UPDATE SET password = EXCLUDED.password;
INSERT INTO auth.two_factor (id, user_id, secret, backup_codes, verified)
VALUES ('${TF}', '${USER}', '${encTotp.replaceAll("'", "''")}', '${encBackup.replaceAll("'", "''")}', true)
ON CONFLICT (id) DO UPDATE SET secret = EXCLUDED.secret, backup_codes = EXCLUDED.backup_codes;
DELETE FROM auth.session WHERE user_id = '${USER}';
`,
  );
});

after(async () => {
  if (facade) await facade.close();
  await closeDbHelpers();
});

async function signInPasswordOnly() {
  assert.ok(facade);
  return facade.auth.api.signInEmail({
    body: { email: EMAIL, password: PASSWORD },
    returnHeaders: true,
  });
}

test("F-02: password-only sign-in yields no VerifiedSession until TOTP", async () => {
  assert.ok(facade && env);
  const { response, headers } = await signInPasswordOnly();
  assert.equal(response?.twoFactorRedirect, true);
  const pending = headersWithCookies(headers);
  assert.equal(await facade.getVerifiedSession(pending), null);

  const code = totpCode(TOTP_SECRET);
  const verified = await facade.auth.api.verifyTOTP({
    body: { code },
    headers: pending,
    returnHeaders: true,
  });
  assert.ok(verified.response);
  const sessionHeaders = headersWithCookies(verified.headers);
  await facade.auth.api.setActiveOrganization({
    body: { organizationId: ORG },
    headers: sessionHeaders,
  });
  // refresh cookie jar after setActive (may rotate session)
  const session = await facade.auth.api.getSession({ headers: sessionHeaders });
  assert.ok(session);
  await psqlAs(
    "auth",
    `UPDATE auth.session SET active_organization_id = '${ORG}' WHERE user_id = '${USER}'`,
  );
  const stamped = await psqlAs(
    "auth",
    `SELECT (two_factor_verified_at IS NOT NULL)::text FROM auth.session WHERE user_id = '${USER}' ORDER BY created_at DESC LIMIT 1`,
  );
  assert.match(stamped, /t|true/i, "TOTP must stamp two_factor_verified_at");
  const vs = await facade.getVerifiedSession(sessionHeaders);
  assert.ok(vs, "VerifiedSession after TOTP");
  assert.equal(vs.role, "admin");
});

test("F-02: backup code also unlocks VerifiedSession", async () => {
  assert.ok(facade && env);
  await psqlAs(
    "auth",
    `
DELETE FROM auth.session WHERE user_id = '${USER}';
UPDATE auth.two_factor SET backup_codes = '${(
      await encryptBackupCodes(
        env.AUTH_FIELD_ENCRYPTION_KEY,
        JSON.stringify([BACKUP, "ccccc-ddddd"]),
        USER,
      )
    ).replaceAll("'", "''")}' WHERE id = '${TF}';
`,
  );
  const { headers } = await signInPasswordOnly();
  const pending = headersWithCookies(headers);
  assert.equal(await facade.getVerifiedSession(pending), null);

  const verified = await facade.auth.api.verifyBackupCode({
    body: { code: BACKUP },
    headers: pending,
    returnHeaders: true,
  });
  assert.ok(verified.response);
  const sessionHeaders = headersWithCookies(verified.headers);
  await psqlAs(
    "auth",
    `UPDATE auth.session SET active_organization_id = '${ORG}' WHERE user_id = '${USER}'`,
  );
  const vs = await facade.getVerifiedSession(sessionHeaders);
  assert.ok(vs, "VerifiedSession after backup code");
});
