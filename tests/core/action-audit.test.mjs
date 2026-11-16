import assert from "node:assert/strict";
import { after, afterEach, test } from "node:test";
import { z } from "zod";
import {
  createAuditWriter,
  createDb,
  createLocalKeyProvider,
  generateMasterKeyBase64,
  parseMasterKeyBase64,
} from "../../template/packages/db/src/index.ts";
import { createCore } from "../../template/packages/core/src/index.ts";
import { ForbiddenError } from "../../template/packages/core/src/engine/errors.ts";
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

const ORG = "00000000-0000-7000-8000-00000000b001";
const USER = "00000000-0000-7000-8000-00000000b002";

const roles = /** @type {const} */ (["member", "admin"]);
const permissions = /** @type {const} */ ({
  member: ["docs.write"],
  admin: ["docs.write", "docs.secret"],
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
CREATE TABLE IF NOT EXISTS app.audit_probe (
  id uuid PRIMARY KEY,
  title text NOT NULL
);
TRUNCATE audit.audit_log;
`,
  );
  return db;
}

test("ForbiddenError → audit denied outside business path", async () => {
  const sql = await setup();
  const audit = createAuditWriter(sql);
  const core = createCore({
    ...requiredCoreDeps(),
    db: sql,
    roles,
    permissions,
    publicActions: /** @type {const} */ ([]),
    audit,
  });
  const action = core.defineAction({
    name: "docs.secret",
    permission: "docs.secret",
    input: z.object({}).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler: async () => ({ ok: true }),
  });
  const session = createTestSession({
    userId: USER,
    orgId: ORG,
    role: "member",
  });
  await assert.rejects(() => action.run({}, session), ForbiddenError);
  const rows = await psqlAs(
    "lecture",
    `SELECT action, result, meta::text FROM audit.audit_log WHERE action = 'docs.secret'`,
  );
  assert.match(rows, /docs\.secret\|denied/);
  assert.doesNotMatch(rows, /@|nir|email/i);
});

test("error after write → business rolled back, audit error kept", async () => {
  const sql = await setup();
  const audit = createAuditWriter(sql);
  const core = createCore({
    ...requiredCoreDeps(),
    db: sql,
    roles,
    permissions,
    publicActions: /** @type {const} */ ([]),
    audit,
  });
  const rowId = "00000000-0000-7000-8000-00000000b010";
  const action = core.defineAction({
    name: "docs.write",
    permission: "docs.write",
    input: z.object({ title: z.string() }).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler: async (input, ctx) => {
      await ctx.tx`
        INSERT INTO app.audit_probe (id, title)
        VALUES (${rowId}::uuid, ${input.title})
      `;
      throw new Error("boom-after-write");
    },
  });
  const session = createTestSession({
    userId: USER,
    orgId: ORG,
    role: "member",
  });
  await assert.rejects(() => action.run({ title: "x" }, session), /boom/);
  const probe = await psqlAs(
    "migrator",
    `SELECT count(*)::text FROM app.audit_probe WHERE id = '${rowId}'`,
  );
  assert.match(probe, /^0$/m);
  const rows = await psqlAs(
    "lecture",
    `SELECT action, result, meta::text FROM audit.audit_log WHERE action = 'docs.write' ORDER BY occurred_at DESC LIMIT 1`,
  );
  assert.match(rows, /docs\.write\|error/);
  assert.match(rows, /errorCode/);
  assert.doesNotMatch(rows, /boom-after-write|title|@/);
});

test("sensitive decrypts aggregate into one allowed audit meta (no plaintext)", async () => {
  const sql = await setup();
  const audit = createAuditWriter(sql);
  const provider = createLocalKeyProvider({
    keys: { v1: parseMasterKeyBase64(generateMasterKeyBase64()) },
    currentKeyId: "v1",
  });
  const core = createCore({
    db: sql,
    roles,
    permissions,
    publicActions: /** @type {const} */ ([]),
    audit,
    keyProvider: provider,
  });
  const action = core.defineAction({
    name: "docs.write",
    permission: "docs.write",
    input: z.object({}).strict(),
    output: z.object({ n: z.number() }),
    handler: async (_input, ctx) => {
      const ref = {
        schema: "app",
        table: "patients",
        column: "nir",
        rowId: "r1",
      };
      const c = await ctx.sensitive.encrypt("2550812345678", ref);
      await ctx.sensitive.decrypt(c, ref);
      await ctx.sensitive.decrypt(c, ref);
      return { n: 1 };
    },
  });
  const session = createTestSession({
    userId: USER,
    orgId: ORG,
    role: "member",
  });
  await action.run({}, session);
  const rows = await psqlAs(
    "lecture",
    `SELECT result, meta::text FROM audit.audit_log WHERE action = 'docs.write' ORDER BY occurred_at DESC LIMIT 1`,
  );
  assert.match(rows, /allowed/);
  assert.match(rows, /app\.patients\.nir/);
  assert.match(rows, /sensitiveRowCount":\s*1/);
  assert.doesNotMatch(rows, /2550812345678/);
});
