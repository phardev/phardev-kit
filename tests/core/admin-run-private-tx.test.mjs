/**
 * Admin runPrivateAction: withAdminRole + allowed audit in the same TX (#91).
 */
import assert from "node:assert/strict";
import { after, afterEach, test } from "node:test";
import { z } from "zod";
import {
  createAuditWriter,
  createDb,
} from "../../template/packages/db/src/index.ts";
import { createCore } from "../../template/packages/core/src/index.ts";
import { createTestSession } from "../../template/packages/core/src/engine/test-session.ts";
import { requiredCoreDeps, resetCoreTestRoles } from "../helpers/core-test.mjs";
import {
  closeDbHelpers,
  connectionUrl,
  LOGIN,
  psqlAs,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";
import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();
resolveTestPassword();

const ORG = "00000000-0000-7000-8000-00000000c001";
const USER = "00000000-0000-7000-8000-00000000c002";
const PROBE = "00000000-0000-7000-8000-00000000c010";

const roles = /** @type {const} */ (["member", "admin"]);
const permissions = /** @type {const} */ ({
  member: ["docs.write"],
  admin: ["docs.write", "docs.admin"],
});

/** @type {ReturnType<typeof createDb> | null} */
let db = null;

afterEach(() => {
  resetCoreTestRoles();
});

after(async () => {
  if (db) await db.end({ timeout: 5 });
  await closeDbHelpers();
});

async function setup() {
  await syncLoginPasswords();
  if (!db) db = createDb(connectionUrl(LOGIN.app));
  await psqlAs(
    "migrator",
    `
CREATE TABLE IF NOT EXISTS app.admin_tx_probe (
  id uuid PRIMARY KEY,
  title text NOT NULL
);
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE app.admin_tx_probe TO app;
GRANT SELECT ON TABLE app.admin_tx_probe TO lecture;
TRUNCATE app.admin_tx_probe;
TRUNCATE audit.audit_log;
GRANT INSERT ON TABLE audit.audit_log TO app;
`,
  );
  return db;
}

function buildAdminAction(sql, handler) {
  const audit = createAuditWriter(sql);
  const core = createCore({
    ...requiredCoreDeps(),
    db: sql,
    roles,
    permissions,
    publicActions: /** @type {const} */ ([]),
    audit,
  });
  return core.defineAction({
    name: "docs.admin",
    permission: "docs.admin",
    input: z.object({ title: z.string() }).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler,
  });
}

test("admin session: action + allowed audit commit together", async () => {
  const sql = await setup();
  const action = buildAdminAction(sql, async (input, ctx) => {
    await ctx.tx`
      INSERT INTO app.admin_tx_probe (id, title)
      VALUES (${PROBE}::uuid, ${input.title})
    `;
    return { ok: true };
  });
  const session = createTestSession({
    userId: USER,
    orgId: ORG,
    role: "admin",
  });
  await action.run({ title: "ok" }, session);
  const probe = await psqlAs(
    "migrator",
    `SELECT count(*)::text FROM app.admin_tx_probe WHERE id = '${PROBE}'`,
  );
  assert.match(probe, /^1$/m);
  const rows = await psqlAs(
    "lecture",
    `SELECT action, result FROM audit.audit_log WHERE action = 'docs.admin'`,
  );
  assert.match(rows, /docs\.admin\|allowed/);
});

test("admin: action failure → no audit row (same TX)", async () => {
  const sql = await setup();
  const action = buildAdminAction(sql, async (input, ctx) => {
    await ctx.tx`
      INSERT INTO app.admin_tx_probe (id, title)
      VALUES (${PROBE}::uuid, ${input.title})
    `;
    throw new Error("boom-admin-action");
  });
  const session = createTestSession({
    userId: USER,
    orgId: ORG,
    role: "admin",
  });
  await assert.rejects(() => action.run({ title: "x" }, session), /boom-admin/);
  const probe = await psqlAs(
    "migrator",
    `SELECT count(*)::text FROM app.admin_tx_probe WHERE id = '${PROBE}'`,
  );
  assert.match(probe, /^0$/m);
  const rows = await psqlAs(
    "lecture",
    `SELECT count(*)::text FROM audit.audit_log WHERE action = 'docs.admin'`,
  );
  assert.match(rows, /^0$/m);
});

test("admin: audit failure → action rolled back (same TX)", async () => {
  const sql = await setup();
  await psqlAs(
    "migrator",
    `REVOKE INSERT ON TABLE audit.audit_log FROM app`,
  );
  try {
    const action = buildAdminAction(sql, async (input, ctx) => {
      await ctx.tx`
        INSERT INTO app.admin_tx_probe (id, title)
        VALUES (${PROBE}::uuid, ${input.title})
      `;
      return { ok: true };
    });
    const session = createTestSession({
      userId: USER,
      orgId: ORG,
      role: "admin",
    });
    await assert.rejects(() => action.run({ title: "x" }, session));
    const probe = await psqlAs(
      "migrator",
      `SELECT count(*)::text FROM app.admin_tx_probe WHERE id = '${PROBE}'`,
    );
    assert.match(probe, /^0$/m);
    const rows = await psqlAs(
      "migrator",
      `SELECT count(*)::text FROM audit.audit_log WHERE action = 'docs.admin'`,
    );
    assert.match(rows, /^0$/m);
  } finally {
    await psqlAs(
      "migrator",
      `GRANT INSERT ON TABLE audit.audit_log TO app`,
    );
  }
});
