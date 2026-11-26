import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { hashPassword, symmetricEncrypt } from "better-auth/crypto";
import { encryptBackupCodes } from "../../template/packages/auth/src/index.ts";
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

const USER = "00000000-0000-7000-8000-000000000801";
const ORG = "00000000-0000-7000-8000-000000000802";
const MEM = "00000000-0000-7000-8000-000000000803";
const ACC = "00000000-0000-7000-8000-000000000804";
const TF = "00000000-0000-7000-8000-000000000805";
const EMAIL = "n2fa@test.local";
const PASSWORD = "NeedsTwoFactor12!";
const TOTP_SECRET = "phardev-n2fa-totp-secret-32b!!";

/** @type {ReturnType<typeof createTestAuth> | null} */
let facade = null;
/** @type {ReturnType<typeof authTestEnv> | null} */
let env = null;

before(async () => {
  await syncLoginPasswords();
  env = authTestEnv();
  facade = createTestAuth({
    env,
    kit: { rolesRequiring2fa: ["admin"] },
  });
  const pwdHash = await hashPassword(PASSWORD);
  const encTotp = await symmetricEncrypt({
    key: env.BETTER_AUTH_SECRET,
    data: TOTP_SECRET,
  });
  const encBackup = await encryptBackupCodes(
    env,
    JSON.stringify(["aaaaa-bbbbb"]),
    USER,
  );
  await psqlAs(
    "auth",
    `
INSERT INTO auth."user" (id, name, email, email_verified, two_factor_enabled)
VALUES ('${USER}', 'N2FA', '${EMAIL}', true, true)
ON CONFLICT (id) DO UPDATE SET two_factor_enabled = true, email = EXCLUDED.email;
INSERT INTO auth.organization (id, name, slug)
VALUES ('${ORG}', 'N2FA Org', 'n2fa-org')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.member (id, organization_id, user_id, role)
VALUES ('${MEM}', '${ORG}', '${USER}', 'admin')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role;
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

test("needsTwoFactorScreen is not a public package export", async () => {
  const authPkg = await import("../../template/packages/auth/src/index.ts");
  assert.equal("needsTwoFactorScreen" in authPkg, false);
});

test("pas de session / headers vides → needsTwoFactorScreen false", async () => {
  assert.ok(facade);
  assert.equal(await facade.needsTwoFactorScreen(new Headers()), false);
});

test("gated role + 2FA not enabled → needsTwoFactorScreen true (enrollment)", async () => {
  assert.ok(facade);
  // BA pending-verify uses two_factor cookie (no session) — helper covers
  // enrollment: session exists, role gated, twoFactorEnabled false.
  await psqlAs(
    "auth",
    `
UPDATE auth."user" SET two_factor_enabled = false WHERE id = '${USER}';
DELETE FROM auth.session WHERE user_id = '${USER}';
`,
  );
  const { headers } = await facade.auth.api.signInEmail({
    body: { email: EMAIL, password: PASSWORD },
    returnHeaders: true,
  });
  const jar = headersWithCookies(headers);
  await psqlAs(
    "auth",
    `UPDATE auth.session SET active_organization_id = '${ORG}' WHERE user_id = '${USER}'`,
  );
  assert.equal(await facade.needsTwoFactorScreen(jar), true);
  assert.equal(await facade.getVerifiedSession(jar), null);
  await psqlAs(
    "auth",
    `UPDATE auth."user" SET two_factor_enabled = true WHERE id = '${USER}'`,
  );
});

test("gated role + verified 2FA → needsTwoFactorScreen false", async () => {
  assert.ok(facade);
  await psqlAs("auth", `DELETE FROM auth.session WHERE user_id = '${USER}'`);
  const { headers } = await facade.auth.api.signInEmail({
    body: { email: EMAIL, password: PASSWORD },
    returnHeaders: true,
  });
  const pending = headersWithCookies(headers);
  const verified = await facade.auth.api.verifyTOTP({
    body: { code: totpCode(TOTP_SECRET) },
    headers: pending,
    returnHeaders: true,
  });
  const sessionHeaders = headersWithCookies(verified.headers);
  await psqlAs(
    "auth",
    `UPDATE auth.session SET active_organization_id = '${ORG}' WHERE user_id = '${USER}'`,
  );
  assert.equal(await facade.needsTwoFactorScreen(sessionHeaders), false);
  assert.ok(await facade.getVerifiedSession(sessionHeaders));
});

test("non-gated role → needsTwoFactorScreen false", async () => {
  assert.ok(facade);
  await psqlAs(
    "auth",
    `
UPDATE auth.member SET role = 'member' WHERE id = '${MEM}';
DELETE FROM auth.session WHERE user_id = '${USER}';
`,
  );
  const plain = createTestAuth({
    env: env ?? authTestEnv(),
    kit: { rolesRequiring2fa: ["admin"] },
  });
  try {
    const { headers } = await plain.auth.api.signInEmail({
      body: { email: EMAIL, password: PASSWORD },
      returnHeaders: true,
    });
    const jar = headersWithCookies(headers);
    await psqlAs(
      "auth",
      `UPDATE auth.session SET active_organization_id = '${ORG}' WHERE user_id = '${USER}'`,
    );
    assert.equal(await plain.needsTwoFactorScreen(jar), false);
  } finally {
    await plain.close();
    await psqlAs(
      "auth",
      `UPDATE auth.member SET role = 'admin' WHERE id = '${MEM}'`,
    );
  }
});
