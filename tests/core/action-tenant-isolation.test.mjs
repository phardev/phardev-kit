import { requiredCoreDeps } from "../helpers/core-test.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import {
  createCore,
  NotFoundError,
} from "../../template/packages/core/src/index.ts";
import { createTestSession } from "../../template/packages/core/src/engine/test-session.ts";
import {
  LOGIN,
  closeDbHelpers,
  connectionUrl,
  psqlAs,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";
import { resetAppRolesForTests } from "../../template/packages/db/src/roles.ts";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixtureSql = readFileSync(
  resolve(__dirname, "../fixtures/db/tenant_docs.sql"),
  "utf8",
);

/** Distinct from tests/db/with-tenant.isolation tenants/docs. */
const ORG_A = "00000000-0000-7000-8000-0000000000c1";
const ORG_B = "00000000-0000-7000-8000-0000000000c2";
const DOC_A = "00000000-0000-7000-8000-0000000000e1";
const DOC_B = "00000000-0000-7000-8000-0000000000e2";

const roles = /** @type {const} */ (["member", "admin"]);
const permissions = /** @type {const} */ ({
  member: ["docs.get", "docs.list"],
  admin: ["docs.get", "docs.list"],
});

/** @type {import("../../template/packages/db/src/client.ts").Sql | null} */
let sql = null;
/** @type {any} */
let listDocs = null;
/** @type {any} */
let getDoc = null;

before(async () => {
  resetAppRolesForTests();
  await syncLoginPasswords();
  try {
    await psqlAs("migrator", fixtureSql);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!/already exists/i.test(msg)) throw err;
  }

  const { createDb, withTenant } = await import(
    "../../template/packages/db/src/client.ts"
  );
  sql = createDb(connectionUrl(LOGIN.app), { max: 4, prepare: true });

  const core = createCore({
    ...requiredCoreDeps(),
    db: sql,
    roles,
    permissions,
    publicActions: /** @type {const} */ ([]),
  });

  listDocs = core.defineAction({
    name: "docs.list",
    permission: "docs.list",
    input: z.object({}).strict(),
    output: z.object({
      items: z.array(z.object({ id: z.string(), title: z.string() })),
    }),
    handler: async (_input, { tx }) => {
      const rows = await tx`
        select id::text as id, title from app.tenant_docs order by title
      `;
      return {
        items: rows.map((r) => ({
          id: String(r.id),
          title: String(r.title),
        })),
      };
    },
  });

  getDoc = core.defineAction({
    name: "docs.get",
    permission: "docs.get",
    input: z.object({ id: z.string().uuid() }).strict(),
    output: z.object({ id: z.string(), title: z.string() }),
    handler: async (input, { tx }) => {
      const rows = await tx`
        select id::text as id, title from app.tenant_docs
        where id = ${input.id}::uuid
      `;
      const row = rows[0];
      if (!row) throw new NotFoundError();
      return { id: String(row.id), title: String(row.title) };
    },
  });

  await withTenant(sql, ORG_A, "member", async (tx) => {
    await tx`
      insert into app.tenant_docs (id, org_id, title)
      values (${DOC_A}::uuid, ${ORG_A}::uuid, 'alpha')
      on conflict (id) do nothing
    `;
  });
  await withTenant(sql, ORG_B, "member", async (tx) => {
    await tx`
      insert into app.tenant_docs (id, org_id, title)
      values (${DOC_B}::uuid, ${ORG_B}::uuid, 'beta')
      on conflict (id) do nothing
    `;
  });
});

after(async () => {
  if (sql) await sql.end({ timeout: 5 });
  await closeDbHelpers();
  resetAppRolesForTests();
});

test("action → withTenant: each tenant only lists own docs", async () => {
  assert.ok(listDocs);
  const forA = await listDocs.run(
    {},
    createTestSession({ userId: "00000000-0000-7000-8000-000000000001", orgId: ORG_A, role: "member" }),
  );
  assert.deepEqual(forA.items, [{ id: DOC_A, title: "alpha" }]);

  const forB = await listDocs.run(
    {},
    createTestSession({ userId: "00000000-0000-7000-8000-000000000002", orgId: ORG_B, role: "member" }),
  );
  assert.deepEqual(forB.items, [{ id: DOC_B, title: "beta" }]);
});

test("other tenant resource → NotFoundError (not Forbidden)", async () => {
  assert.ok(getDoc);
  await assert.rejects(
    () =>
      getDoc.run(
        { id: DOC_B },
        createTestSession({ userId: "00000000-0000-7000-8000-000000000001", orgId: ORG_A, role: "member" }),
      ),
    (err) => {
      assert.ok(err instanceof NotFoundError);
      assert.equal(err.code, "NOT_FOUND");
      return true;
    },
  );
});
