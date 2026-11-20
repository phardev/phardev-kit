import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import {
  configureAppRoles,
  createAuditWriter,
  createDb,
  generateMasterKeyBase64,
  resetAppRolesForTests,
  sessionRoleSourceGrantSql,
} from "../../template/packages/db/src/index.ts";
import { createAuditAuthEventSink } from "../../template/packages/auth/src/index.ts";
import { authTestEnv, createTestAuth } from "../helpers/auth-test-env.mjs";
import {
  closeDbHelpers,
  connectionUrl,
  LOGIN,
  psqlAs,
  psqlSuper,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";
import { signedSessionCookieHeader } from "../helpers/sign-session-cookie.mjs";
import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();
resolveTestPassword();

const USER = "00000000-0000-7000-8000-00000000c2a1";
const ORG = "00000000-0000-7000-8000-00000000c2a2";
const MEM = "00000000-0000-7000-8000-00000000c2a3";
const SES = "00000000-0000-7000-8000-00000000c2a4";
const TOKEN = "session-role-unresolved-audit";

const SOURCE = {
  schema: "app",
  table: "session_role_probe",
  column: "org_kind",
};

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
`);
  await psqlSuper(sessionRoleSourceGrantSql(SOURCE));

  await psqlAs(
    "auth",
    `
INSERT INTO auth."user" (id, name, email, email_verified)
VALUES ('${USER}', 'Audit', 'audit-role@test.local', true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.organization (id, name, slug)
VALUES ('${ORG}', 'Audit Org', 'audit-role-org')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.member (id, organization_id, user_id, role)
VALUES ('${MEM}', '${ORG}', '${USER}', 'member')
ON CONFLICT (id) DO UPDATE SET role = 'member';
INSERT INTO auth.session (id, expires_at, token, user_id, active_organization_id)
VALUES ('${SES}', now() + interval '1 hour', '${TOKEN}', '${USER}', '${ORG}')
ON CONFLICT (id) DO UPDATE SET
  token = EXCLUDED.token,
  active_organization_id = EXCLUDED.active_organization_id;
`,
  );

  await psqlSuper(`
INSERT INTO app.session_role_probe (org_id, org_kind, secret_payload)
VALUES ('${ORG}', 'pharmacie', 'secret')
ON CONFLICT (org_id) DO UPDATE SET org_kind = EXCLUDED.org_kind;
`);
});

after(async () => {
  await psqlSuper(`DROP TABLE IF EXISTS app.session_role_probe;`).catch(() => {});
  resetAppRolesForTests();
  await closeDbHelpers();
});

test("SESSION_ROLE_UNRESOLVED → audit_log denied with code, userId, orgId", async () => {
  const env = authTestEnv();
  const db = createDb(connectionUrl(LOGIN.app));
  const sink = createAuditAuthEventSink({
    audit: createAuditWriter(db),
    subjectHmacKey: generateMasterKeyBase64(),
  });
  await psqlAs("migrator", `TRUNCATE audit.audit_log;`);

  const facade = createTestAuth({
    env,
    events: sink,
    kit: {
      rolesRequiring2fa: [],
      sessionRoleSource: SOURCE,
      resolveSessionRole: async () => "",
    },
  });
  try {
    const headers = await signedSessionCookieHeader(
      TOKEN,
      env.BETTER_AUTH_SECRET,
    );
    assert.equal(await facade.getVerifiedSession(headers), null);

    const rows = await psqlAs(
      "lecture",
      `SELECT action, result, actor_user_id::text, actor_org_id::text, meta::text
       FROM audit.audit_log ORDER BY occurred_at`,
    );
    assert.match(rows, /auth\.session_role_unresolved\|denied/);
    assert.match(rows, new RegExp(USER));
    assert.match(rows, new RegExp(ORG));
    assert.match(rows, /SESSION_ROLE_UNRESOLVED/);
    assert.doesNotMatch(rows, /secret|password|email/i);
  } finally {
    await facade.close();
    await db.end({ timeout: 5 });
  }
});
