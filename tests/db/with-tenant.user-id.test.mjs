import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  LOGIN,
  closeDbHelpers,
  connectionUrl,
  psqlAs,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";
import {
  configureAppRoles,
  resetAppRolesForTests,
} from "../../template/packages/db/src/roles.ts";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixtureSql = readFileSync(
  resolve(__dirname, "../fixtures/db/user_notes.sql"),
  "utf8",
);

/** @type {import("../../template/packages/db/src/client.ts").Sql | null} */
let sql = null;
/** @type {typeof import("../../template/packages/db/src/client.ts").withTenant | null} */
let withTenant = null;
/** @type {typeof import("../../template/packages/db/src/client.ts").withTenantFromSession | null} */
let withTenantFromSession = null;

const ORG = "00000000-0000-7000-8000-0000000000a1";
const USER_A1 = "00000000-0000-7000-8000-000000000001";
const USER_A2 = "00000000-0000-7000-8000-000000000002";
const NOTE_A1 = "00000000-0000-7000-8000-0000000000d1";
const NOTE_A2 = "00000000-0000-7000-8000-0000000000d2";

/** @param {string} userId */
function session(userId) {
  return { userId, orgId: ORG, role: "member" };
}

before(async () => {
  resetAppRolesForTests();
  configureAppRoles(["member", "admin", "auditor"]);
  await syncLoginPasswords();
  try {
    await psqlAs("migrator", fixtureSql);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!/already exists/i.test(msg)) throw err;
  }

  const client = await import("../../template/packages/db/src/client.ts");
  withTenant = client.withTenant;
  withTenantFromSession = client.withTenantFromSession;
  sql = client.createDb(connectionUrl(LOGIN.app), { max: 4, prepare: true });
});

after(async () => {
  if (sql) await sql.end({ timeout: 5 });
  await closeDbHelpers();
  resetAppRolesForTests();
});

test("public API: no free userId arg; withTenant never sets app.user_id", async () => {
  assert.ok(sql && withTenant);
  const dbApi = await import("../../template/packages/db/src/index.ts");
  assert.equal(typeof dbApi.withTenant, "function");
  assert.equal(typeof dbApi.withTenantFromSession, "function");
  assert.equal(dbApi.withTenant.length, 4);
  assert.equal(dbApi.withTenantFromSession.length, 3);
  const forgeExports = Object.keys(dbApi).filter(
    (k) => /userId|setUser|bindUser|asUser/i.test(k) && k !== "sessionUserSql",
  );
  assert.deepEqual(forgeExports, []);

  // Extra 5th arg must be ignored — forging via withTenant is impossible.
  const rows = await withTenant(
    sql,
    ORG,
    "member",
    async (tx) => {
      return tx`
        select nullif(current_setting('app.user_id', true), '') as user_id
      `;
    },
    USER_A1,
  );
  assert.equal(rows[0]?.user_id, null);
});

test("policy by user: A1 sees own note, not A2's (same org)", async () => {
  assert.ok(sql && withTenantFromSession);

  await withTenantFromSession(sql, session(USER_A1), async (tx) => {
    await tx`
      insert into app.user_notes (id, org_id, user_id, body)
      values (${NOTE_A1}::uuid, ${ORG}::uuid, ${USER_A1}::uuid, 'note-a1')
    `;
  });

  await withTenantFromSession(sql, session(USER_A2), async (tx) => {
    await tx`
      insert into app.user_notes (id, org_id, user_id, body)
      values (${NOTE_A2}::uuid, ${ORG}::uuid, ${USER_A2}::uuid, 'note-a2')
    `;
  });

  const forA1 = await withTenantFromSession(sql, session(USER_A1), async (tx) => {
    return tx`select id::text, body from app.user_notes order by body`;
  });
  assert.deepEqual(
    forA1.map((r) => ({ id: r.id, body: r.body })),
    [{ id: NOTE_A1, body: "note-a1" }],
  );

  const forA2 = await withTenantFromSession(sql, session(USER_A2), async (tx) => {
    return tx`select id::text, body from app.user_notes order by body`;
  });
  assert.deepEqual(
    forA2.map((r) => ({ id: r.id, body: r.body })),
    [{ id: NOTE_A2, body: "note-a2" }],
  );
});

test("without user (withTenant): SELECT user_notes → 0 rows", async () => {
  assert.ok(sql && withTenant);

  const rows = await withTenant(sql, ORG, "member", async (tx) => {
    return tx`select id from app.user_notes`;
  });
  assert.equal(rows.length, 0);
});

test("reused pool connection: no residual app.user_id (bare + withTenant)", async () => {
  assert.ok(sql && withTenant && withTenantFromSession);

  await withTenantFromSession(sql, session(USER_A1), async (tx) => {
    const seen = await tx`select id from app.user_notes`;
    assert.equal(seen.length, 1);
  });

  const bare = await sql`select id from app.user_notes`;
  assert.equal(bare.length, 0);

  const system = await withTenant(sql, ORG, "member", async (tx) => {
    return tx`select id from app.user_notes`;
  });
  assert.equal(system.length, 0);
});

test("withTenantFromSession binds userId via set_config (parameter)", async () => {
  assert.ok(sql && withTenantFromSession);

  const rows = await withTenantFromSession(sql, session(USER_A1), async (tx) => {
    return tx`select current_setting('app.user_id', true) as user_id`;
  });
  assert.equal(rows[0]?.user_id, USER_A1);
});
