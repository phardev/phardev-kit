import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import {
  closeDbHelpers,
  psqlAs,
  resolveTestPassword,
  syncLoginPasswords,
  tryPsqlAs,
} from "../helpers/db-test.mjs";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

resolveTestPassword();

const USER = "00000000-0000-7000-8000-000000000401";
const ORG = "00000000-0000-7000-8000-000000000402";
const ACC = "00000000-0000-7000-8000-000000000403";
const VER = "00000000-0000-7000-8000-000000000404";
const SES = "00000000-0000-7000-8000-000000000405";
const TF = "00000000-0000-7000-8000-000000000406";

before(async () => {
  await syncLoginPasswords();
  await psqlAs(
    "auth",
    `
INSERT INTO auth."user" (id, name, email, email_verified, two_factor_enabled)
VALUES ('${USER}', 'Lec', 'lec@test.local', true, true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.organization (id, name, slug)
VALUES ('${ORG}', 'Lec Org', 'lec-org')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.account (id, account_key, provider_key, user_id, password)
VALUES ('${ACC}', '${USER}', 'credential', '${USER}', 'hash-secret-value')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.verification (id, identifier, value, expires_at)
VALUES ('${VER}', 'reset-password:tok', '${USER}', now() + interval '1 hour')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.session (id, expires_at, token, user_id, active_organization_id)
VALUES ('${SES}', now() + interval '1 hour', 'lec-session-token-secret', '${USER}', '${ORG}')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.two_factor (id, user_id, secret, backup_codes)
VALUES ('${TF}', '${USER}', 'totp-secret-cipher', 'backup-cipher')
ON CONFLICT (id) DO NOTHING;
`,
  );
});

after(async () => {
  await closeDbHelpers();
});

test("lecture role cannot read auth secret columns", async () => {
  for (const sql of [
    `SELECT password FROM auth.account WHERE id = '${ACC}'`,
    `SELECT token FROM auth.session WHERE id = '${SES}'`,
    `SELECT identifier, value FROM auth.verification WHERE id = '${VER}'`,
    `SELECT secret FROM auth.two_factor WHERE id = '${TF}'`,
    `SELECT backup_codes FROM auth.two_factor WHERE id = '${TF}'`,
  ]) {
    const denied = await tryPsqlAs("lecture", sql);
    assert.equal(denied.ok, false, sql);
    assert.match(denied.error, /permission denied/i, denied.error);
  }
});
