import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import {
  configureAppRoles,
  resetAppRolesForTests,
  sessionRoleSourceGrantSql,
} from "../../template/packages/db/src/index.ts";
import { authTestEnv, createTestAuth } from "../helpers/auth-test-env.mjs";
import {
  closeDbHelpers,
  psqlAs,
  psqlSuper,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";
import { signedSessionCookieHeader } from "../helpers/sign-session-cookie.mjs";
import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();
resolveTestPassword();

const USER = "00000000-0000-7000-8000-00000000c1a1";
const ORG = "00000000-0000-7000-8000-00000000c1a2";
const MEM = "00000000-0000-7000-8000-00000000c1a3";
const SES = "00000000-0000-7000-8000-00000000c1a4";
const TOKEN = "resolve-session-role-token";

const SOURCE = {
  schema: "app",
  table: "session_role_probe",
  column: "org_kind",
};

/** @type {ReturnType<typeof createTestAuth> | null} */
let facade = null;
/** @type {ReturnType<typeof authTestEnv> | null} */
let env = null;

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
VALUES ('${USER}', 'Role', 'role@test.local', true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.organization (id, name, slug)
VALUES ('${ORG}', 'Role Org', 'role-org')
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

  env = authTestEnv();
  facade = createTestAuth({
    env,
    kit: {
      rolesRequiring2fa: [],
      sessionRoleSource: SOURCE,
      resolveSessionRole: async ({ readRoleColumn, membershipRole }) => {
        assert.equal(membershipRole, "member");
        const kind = await readRoleColumn();
        return kind ?? undefined;
      },
    },
  });
});

after(async () => {
  if (facade) await facade.close();
  await psqlSuper(`DROP TABLE IF EXISTS app.session_role_probe;`).catch(() => {});
  resetAppRolesForTests();
  await closeDbHelpers();
});

test("resolveSessionRole mints VerifiedSession from declared column", async () => {
  assert.ok(facade && env);
  const headers = await signedSessionCookieHeader(
    TOKEN,
    env.BETTER_AUTH_SECRET,
  );
  const session = await facade.getVerifiedSession(headers);
  assert.ok(session);
  assert.equal(session.userId, USER);
  assert.equal(session.orgId, ORG);
  assert.equal(session.role, "pharmacie");
});

test("fail-closed: unresolved role yields no VerifiedSession", async () => {
  assert.ok(env);
  const closed = createTestAuth({
    env,
    kit: {
      rolesRequiring2fa: [],
      sessionRoleSource: SOURCE,
      resolveSessionRole: async () => "not-a-configured-role",
    },
  });
  try {
    const headers = await signedSessionCookieHeader(
      TOKEN,
      env.BETTER_AUTH_SECRET,
    );
    assert.equal(await closed.getVerifiedSession(headers), null);
  } finally {
    await closed.close();
  }
});

test("fail-closed: hook throw → no session (SESSION_ROLE_UNRESOLVED)", async () => {
  assert.ok(env);
  const { SessionRoleUnresolvedError } = await import(
    "../../template/packages/auth/src/session-role-errors.ts"
  );
  const { resolveFinalSessionRole } = await import(
    "../../template/packages/auth/src/resolve-session-role.ts"
  );

  await assert.rejects(
    () =>
      resolveFinalSessionRole({
        kit: {
          resolveSessionRole: async () => {
            throw new Error("db exploded");
          },
        },
        userId: USER,
        orgId: ORG,
        membershipRole: "member",
        mappedOrgRole: "member",
        readRoleColumn: async () => "pharmacie",
      }),
    (err) => {
      assert.ok(err instanceof SessionRoleUnresolvedError);
      assert.equal(err.code, "SESSION_ROLE_UNRESOLVED");
      return true;
    },
  );

  const closed = createTestAuth({
    env,
    kit: {
      rolesRequiring2fa: [],
      sessionRoleSource: SOURCE,
      resolveSessionRole: async () => {
        throw new Error("db exploded");
      },
    },
  });
  try {
    const headers = await signedSessionCookieHeader(
      TOKEN,
      env.BETTER_AUTH_SECRET,
    );
    assert.equal(await closed.getVerifiedSession(headers), null);
  } finally {
    await closed.close();
  }
});
