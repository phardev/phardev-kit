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

const USER = "00000000-0000-7000-8000-000000000101";
const ORG = "00000000-0000-7000-8000-000000000102";
const ACC = "00000000-0000-7000-8000-000000000103";
const VER = "00000000-0000-7000-8000-000000000104";
const SES = "00000000-0000-7000-8000-000000000105";

before(async () => {
  await syncLoginPasswords();
  await psqlAs(
    "auth",
    `
INSERT INTO auth."user" (id, name, email, email_verified)
VALUES ('${USER}', 'Iso', 'iso@test.local', true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.organization (id, name, slug)
VALUES ('${ORG}', 'Iso Org', 'iso-org')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.account (id, account_key, provider_key, user_id, password)
VALUES ('${ACC}', '${USER}', 'credential', '${USER}', 'hash-secret-value')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.verification (id, identifier, value, expires_at)
VALUES ('${VER}', 'reset-password:tok', '${USER}', now() + interval '1 hour')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.session (id, expires_at, token, user_id, active_organization_id)
VALUES ('${SES}', now() + interval '1 hour', 'iso-session-token-secret', '${USER}', '${ORG}')
ON CONFLICT (id) DO NOTHING;
`,
  );
});

after(async () => {
  await closeDbHelpers();
});

test("app role cannot read auth password / tokens / session token", async () => {
  for (const sql of [
    `SELECT password FROM auth.account WHERE id = '${ACC}'`,
    `SELECT token FROM auth.session WHERE id = '${SES}'`,
    `SELECT identifier, value FROM auth.verification WHERE id = '${VER}'`,
    `SELECT secret, backup_codes FROM auth.two_factor LIMIT 1`,
  ]) {
    const denied = await tryPsqlAs("app", sql);
    assert.equal(denied.ok, false, sql);
    assert.match(denied.error, /permission denied/i, denied.error);
  }
});

test("auth_svc can read auth secret columns", async () => {
  const pwd = await psqlAs(
    "auth",
    `SELECT password FROM auth.account WHERE id = '${ACC}'`,
  );
  assert.match(pwd, /hash-secret-value/);
});
