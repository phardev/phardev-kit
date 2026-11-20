import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { z } from "zod";
import { createCore } from "../../template/packages/core/src/index.ts";
import { createTestSession } from "../../template/packages/core/src/engine/test-session.ts";
import {
  ENVELOPE_PREFIX,
} from "../../template/packages/db/src/crypto/envelope.ts";
import { requiredCoreDeps, resetCoreTestRoles } from "../helpers/core-test.mjs";
import {
  LOGIN,
  closeDbHelpers,
  connectionUrl,
  psqlAs,
  psqlSuper,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";
import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();
resolveTestPassword();

const ORG = "00000000-0000-7000-8000-00000000e0a1";
const roles = /** @type {const} */ (["member", "admin"]);
const permissions = /** @type {const} */ ({
  member: ["outbox.demo"],
  admin: ["outbox.demo"],
});

/** @type {import("../../template/packages/db/src/client.ts").Sql | null} */
let sql = null;
/** @type {any} */
let enqueueThenFail = null;
/** @type {any} */
let enqueueOk = null;

before(async () => {
  resetCoreTestRoles();
  await syncLoginPasswords();
  await psqlSuper(`
INSERT INTO auth.organization (id, name, slug)
VALUES ('${ORG}', 'Outbox Org', 'outbox-org')
ON CONFLICT (id) DO NOTHING;
`);
  const { createDb } = await import("../../template/packages/db/src/client.ts");
  sql = createDb(connectionUrl(LOGIN.app), { max: 4, prepare: true });
  const core = createCore({
    ...requiredCoreDeps(),
    db: sql,
    roles,
    permissions,
    publicActions: /** @type {const} */ ([]),
  });

  enqueueThenFail = core.defineAction({
    name: "outbox.demoFail",
    permission: "outbox.demo",
    input: z.object({ secret: z.string() }).strict(),
    output: z.object({ id: z.string() }),
    handler: async (input, ctx) => {
      await ctx.enqueueOutbound({
        service: "probe",
        operation: "send",
        payload: { secret: input.secret },
      });
      throw new Error("boom after enqueue");
    },
  });

  enqueueOk = core.defineAction({
    name: "outbox.demo",
    permission: "outbox.demo",
    input: z.object({ secret: z.string() }).strict(),
    output: z.object({ id: z.string() }),
    handler: async (input, ctx) =>
      ctx.enqueueOutbound({
        service: "probe",
        operation: "send",
        payload: { secret: input.secret },
      }),
  });
});

after(async () => {
  if (sql) await sql.end({ timeout: 5 });
  await closeDbHelpers();
  resetCoreTestRoles();
});

test("outbox row rolls back with the business transaction", async () => {
  const session = createTestSession({
    userId: "00000000-0000-7000-8000-00000000e001",
    orgId: ORG,
    role: "member",
  });
  await assert.rejects(
    () => enqueueThenFail.run({ secret: "should-not-persist" }, session),
    /boom after enqueue/,
  );
  const count = await psqlAs(
    "worker",
    `SELECT count(*)::text FROM app.outbox WHERE org_id = '${ORG}';`,
  );
  assert.equal(count.trim(), "0");
});

test("payload is encrypted at rest (not plaintext)", async () => {
  const session = createTestSession({
    userId: "00000000-0000-7000-8000-00000000e001",
    orgId: ORG,
    role: "member",
  });
  const secret = "pii-should-be-cipher";
  const { id } = await enqueueOk.run({ secret }, session);
  const row = await psqlAs(
    "worker",
    `SELECT payload FROM app.outbox WHERE id = '${id}';`,
  );
  assert.match(row, new RegExp(ENVELOPE_PREFIX));
  assert.doesNotMatch(row, new RegExp(secret));
});
