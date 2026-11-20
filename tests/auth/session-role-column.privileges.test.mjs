import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import {
  configureAppRoles,
  resetAppRolesForTests,
  ROLE_LOOKUP_ORG_GUC,
  sessionRoleSourceGrantSql,
} from "../../template/packages/db/src/index.ts";
import { createReadRoleColumn } from "../../template/packages/auth/src/read-session-role-column.ts";
import { createAuthDb } from "../../template/packages/auth/src/create-auth-db.ts";
import {
  closeDbHelpers,
  connectionUrl,
  LOGIN,
  psqlAs,
  psqlSuper,
  resolveTestPassword,
  syncLoginPasswords,
  tryPsqlAs,
} from "../helpers/db-test.mjs";
import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();
resolveTestPassword();

const ORG_A = "00000000-0000-7000-8000-00000000c0a1";
const ORG_B = "00000000-0000-7000-8000-00000000c0b1";
const SOURCE = {
  schema: "app",
  table: "session_role_probe",
  column: "org_kind",
};

/** @type {ReturnType<typeof createAuthDb> | null} */
let authDb = null;

before(async () => {
  await syncLoginPasswords();
  resetAppRolesForTests();
  configureAppRoles(["member", "admin", "pharmacie"]);

  await psqlSuper(`
DROP TABLE IF EXISTS app.session_role_probe;
CREATE TABLE app.session_role_probe (
  org_id uuid PRIMARY KEY,
  org_kind text NOT NULL,
  secret_payload text NOT NULL
);
ALTER TABLE app.session_role_probe OWNER TO migrator;
ALTER TABLE app.session_role_probe ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.session_role_probe FORCE ROW LEVEL SECURITY;
INSERT INTO auth.organization (id, name, slug)
VALUES
  ('${ORG_A}', 'Probe A', 'probe-a'),
  ('${ORG_B}', 'Probe B', 'probe-b')
ON CONFLICT (id) DO NOTHING;
INSERT INTO app.session_role_probe (org_id, org_kind, secret_payload)
VALUES
  ('${ORG_A}', 'pharmacie', 'top-secret-a'),
  ('${ORG_B}', 'admin', 'top-secret-b');
`);

  await psqlSuper(sessionRoleSourceGrantSql(SOURCE));

  authDb = createAuthDb(connectionUrl(LOGIN.auth));
});

after(async () => {
  if (authDb) await authDb.client.end({ timeout: 5 });
  await psqlSuper(`DROP TABLE IF EXISTS app.session_role_probe;`).catch(() => {});
  resetAppRolesForTests();
  await closeDbHelpers();
});

test("auth_svc reads declared role column via readRoleColumn", async () => {
  assert.ok(authDb);
  const read = createReadRoleColumn(authDb, SOURCE);
  assert.equal(await read(ORG_A), "pharmacie");
});

test("auth_svc cannot SELECT undeclared column on same table", async () => {
  const denied = await tryPsqlAs(
    "auth",
    `
BEGIN;
SELECT set_config('${ROLE_LOOKUP_ORG_GUC}', '${ORG_A}', true);
SELECT secret_payload FROM app.session_role_probe WHERE org_id = '${ORG_A}';
COMMIT;
`,
  );
  assert.equal(denied.ok, false, denied.error);
  assert.match(denied.error, /permission denied/i, denied.error);
});

test("auth_svc cannot SELECT another app table without grant", async () => {
  const denied = await tryPsqlAs(
    "auth",
    `SELECT id FROM app.outbox LIMIT 1`,
  );
  assert.equal(denied.ok, false, denied.error);
  assert.match(denied.error, /permission denied/i, denied.error);
});

test("auth_svc can SELECT only granted columns for lookup org", async () => {
  const ok = await psqlAs(
    "auth",
    `
BEGIN;
SELECT set_config('${ROLE_LOOKUP_ORG_GUC}', '${ORG_A}', true);
SELECT org_kind FROM app.session_role_probe WHERE org_id = '${ORG_A}';
COMMIT;
`,
  );
  assert.match(ok, /pharmacie/);
});

test("auth_svc cannot read another org row under role_lookup policy", async () => {
  // set_config returns its value in the multi-statement result — assert on SELECT.
  const byId = await psqlAs(
    "auth",
    `
BEGIN;
SELECT set_config('${ROLE_LOOKUP_ORG_GUC}', '${ORG_A}', true);
SELECT org_kind FROM app.session_role_probe WHERE org_id = '${ORG_B}';
COMMIT;
`,
  );
  assert.doesNotMatch(byId, /admin/);

  const onlyA = await psqlAs(
    "auth",
    `
BEGIN;
SELECT set_config('${ROLE_LOOKUP_ORG_GUC}', '${ORG_A}', true);
SELECT org_id::text FROM app.session_role_probe ORDER BY 1;
COMMIT;
`,
  );
  assert.match(onlyA, new RegExp(ORG_A));
  assert.doesNotMatch(onlyA, new RegExp(ORG_B));
});
