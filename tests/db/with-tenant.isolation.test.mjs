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
  resolve(__dirname, "../fixtures/db/tenant_docs.sql"),
  "utf8",
);

/** @type {import("../../template/packages/db/src/client.ts").Sql | null} */
let sql = null;
/** @type {typeof import("../../template/packages/db/src/client.ts").withTenant | null} */
let withTenant = null;

const ORG_A = "00000000-0000-7000-8000-0000000000a1";
const ORG_B = "00000000-0000-7000-8000-0000000000b2";
const DOC_A = "00000000-0000-7000-8000-0000000000d1";
const DOC_B = "00000000-0000-7000-8000-0000000000d2";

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
  sql = client.createDb(connectionUrl(LOGIN.app), { max: 4, prepare: true });
});

after(async () => {
  if (sql) await sql.end({ timeout: 5 });
  await closeDbHelpers();
  resetAppRolesForTests();
});

test("withTenant isolates two tenants for role app (direct access)", async () => {
  assert.ok(sql && withTenant);

  await withTenant(sql, ORG_A, "member", async (tx) => {
    await tx`
      insert into app.tenant_docs (id, org_id, title)
      values (${DOC_A}::uuid, ${ORG_A}::uuid, 'alpha')
    `;
  });

  await withTenant(sql, ORG_B, "auditor", async (tx) => {
    await tx`
      insert into app.tenant_docs (id, org_id, title)
      values (${DOC_B}::uuid, ${ORG_B}::uuid, 'beta')
    `;
  });

  const forA = await withTenant(sql, ORG_A, "member", async (tx) => {
    return tx`select id::text, title from app.tenant_docs order by title`;
  });
  assert.deepEqual(
    forA.map((r) => ({ id: r.id, title: r.title })),
    [{ id: DOC_A, title: "alpha" }],
  );

  const forB = await withTenant(sql, ORG_B, "member", async (tx) => {
    return tx`select id::text, title from app.tenant_docs order by title`;
  });
  assert.deepEqual(
    forB.map((r) => ({ id: r.id, title: r.title })),
    [{ id: DOC_B, title: "beta" }],
  );
});

test("reused connection after withTenant: no context → zero rows, no error", async () => {
  assert.ok(sql && withTenant);

  await withTenant(sql, ORG_A, "member", async (tx) => {
    const rows = await tx`select id from app.tenant_docs`;
    assert.equal(rows.length, 1);
  });

  const rows = await sql`select id from app.tenant_docs`;
  assert.equal(rows.length, 0);
});

test("withTenant (system path): app.user_id GUC stays empty", async () => {
  assert.ok(sql && withTenant);

  const rows = await withTenant(sql, ORG_A, "member", async (tx) => {
    return tx`
      select nullif(current_setting('app.user_id', true), '') as user_id
    `;
  });
  assert.equal(rows[0]?.user_id, null);
});
