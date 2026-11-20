import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import {
  configureAppRoles,
  resetAppRolesForTests,
  sessionRoleSourceGrantSql,
} from "../../template/packages/db/src/index.ts";
import { SessionRoleUnresolvedError } from "../../template/packages/auth/src/session-role-errors.ts";
import { resolveFinalSessionRole } from "../../template/packages/auth/src/resolve-session-role.ts";
import { authTestEnv, createTestAuth } from "../helpers/auth-test-env.mjs";
import {
  closeDbHelpers,
  psqlAs,
  psqlSuper,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";
import { recordingEvents } from "../helpers/sinks-test.mjs";
import { signedSessionCookieHeader } from "../helpers/sign-session-cookie.mjs";
import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();
resolveTestPassword();

const USER = "00000000-0000-7000-8000-00000000c1a1";
const ORG = "00000000-0000-7000-8000-00000000c1a2";
const ORG_B = "00000000-0000-7000-8000-00000000c1b2";
const MEM = "00000000-0000-7000-8000-00000000c1a3";
const SES = "00000000-0000-7000-8000-00000000c1a4";
const SES_NM = "00000000-0000-7000-8000-00000000c1a5";
const TOKEN = "resolve-session-role-token";
const TOKEN_NM = "resolve-session-role-nonmember";

const SOURCE = {
  schema: "app",
  table: "session_role_probe",
  column: "org_kind",
};

/** @type {ReturnType<typeof createTestAuth> | null} */
let facade = null;
/** @type {ReturnType<typeof authTestEnv> | null} */
let env = null;
/** @type {ReturnType<typeof recordingEvents> | null} */
let events = null;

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
VALUES
  ('${ORG}', 'Role Org', 'role-org'),
  ('${ORG_B}', 'Other Org', 'other-org')
ON CONFLICT (id) DO NOTHING;
INSERT INTO auth.member (id, organization_id, user_id, role)
VALUES ('${MEM}', '${ORG}', '${USER}', 'member')
ON CONFLICT (id) DO UPDATE SET role = 'member';
INSERT INTO auth.session (id, expires_at, token, user_id, active_organization_id)
VALUES
  ('${SES}', now() + interval '1 hour', '${TOKEN}', '${USER}', '${ORG}'),
  ('${SES_NM}', now() + interval '1 hour', '${TOKEN_NM}', '${USER}', '${ORG_B}')
ON CONFLICT (id) DO UPDATE SET
  token = EXCLUDED.token,
  active_organization_id = EXCLUDED.active_organization_id;
`,
  );

  await psqlSuper(`
INSERT INTO app.session_role_probe (org_id, org_kind, secret_payload)
VALUES
  ('${ORG}', 'pharmacie', 'secret'),
  ('${ORG_B}', 'admin', 'other-secret')
ON CONFLICT (org_id) DO UPDATE SET org_kind = EXCLUDED.org_kind;
`);

  env = authTestEnv();
  events = recordingEvents();
  facade = createTestAuth({
    env,
    events,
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

test("sans hook: rôle = mapOrgRole (comportement inchangé)", async () => {
  assert.ok(env);
  const plain = createTestAuth({
    env,
    kit: { rolesRequiring2fa: [] },
  });
  try {
    const headers = await signedSessionCookieHeader(
      TOKEN,
      env.BETTER_AUTH_SECRET,
    );
    const session = await plain.getVerifiedSession(headers);
    assert.ok(session);
    assert.equal(session.role, "member");
  } finally {
    await plain.close();
  }
});

test("non-membre: refus et hook jamais appelé", async () => {
  assert.ok(env);
  let hookCalls = 0;
  const spy = createTestAuth({
    env,
    kit: {
      rolesRequiring2fa: [],
      sessionRoleSource: SOURCE,
      resolveSessionRole: async () => {
        hookCalls += 1;
        return "pharmacie";
      },
    },
  });
  try {
    const headers = await signedSessionCookieHeader(
      TOKEN_NM,
      env.BETTER_AUTH_SECRET,
    );
    assert.equal(await spy.getVerifiedSession(headers), null);
    assert.equal(hookCalls, 0);
  } finally {
    await spy.close();
  }
});

for (const empty of [undefined, null, ""]) {
  test(`fail-closed: hook returns ${JSON.stringify(empty)} → SESSION_ROLE_UNRESOLVED`, async () => {
    await assert.rejects(
      () =>
        resolveFinalSessionRole({
          kit: {
            resolveSessionRole: async () => empty,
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
  });
}

test("fail-closed: unresolved role yields no VerifiedSession", async () => {
  assert.ok(env);
  const closed = createTestAuth({
    env,
    events: recordingEvents(),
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

test("fail-closed: hook throw → null + event SESSION_ROLE_UNRESOLVED", async () => {
  assert.ok(env);
  const sink = recordingEvents();
  const closed = createTestAuth({
    env,
    events: sink,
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
    const denied = sink.events.filter(
      (e) => e.type === "session_role_unresolved",
    );
    assert.equal(denied.length, 1);
    assert.equal(denied[0].code, "SESSION_ROLE_UNRESOLVED");
    assert.equal(denied[0].userId, USER);
    assert.equal(denied[0].orgId, ORG);
  } finally {
    await closed.close();
  }
});
