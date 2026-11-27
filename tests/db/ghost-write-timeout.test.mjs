/**
 * Anti ghost-write: actionTimeoutMs longer than a short session transaction_timeout.
 * Insert then sleep past the TX deadline → row must not exist after abort.
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { z } from "zod";
import { createCore } from "../../template/packages/core/src/index.ts";
import { TimeoutError } from "../../template/packages/core/src/engine/errors.ts";
import { createTestSession } from "../../template/packages/core/src/engine/test-session.ts";
import {
  LOGIN,
  closeDbHelpers,
  connectionUrl,
  createCarrierDb,
  getActiveDbName,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";
import { requiredCoreDeps, resetCoreTestRoles } from "../helpers/core-test.mjs";
import { useFileDatabase } from "../helpers/file-db.mjs";
import { configureAppRoles } from "../../template/packages/db/src/roles.ts";

useFileDatabase();

const ORG = "00000000-0000-7000-8000-0000000000a1";
const USER = "00000000-0000-7000-8000-000000000001";
const ROW_ID = "00000000-0000-7000-8000-0000000000f1";

/** @type {string | null} */
let dbName = null;
/** @type {import("../../template/packages/db/src/client.ts").Sql | null} */
let sql = null;

before(async () => {
  resetCoreTestRoles();
  configureAppRoles(["member", "admin"]);
  await syncLoginPasswords();
  dbName = getActiveDbName();
  assert.ok(dbName, "file database must be active");

  const migrator = await createCarrierDb("migrator", { prepare: false });
  try {
    await migrator.unsafe(`
CREATE TABLE IF NOT EXISTS app.timeout_probe (
  id uuid PRIMARY KEY,
  label text NOT NULL
)`);
  } finally {
    await migrator.end({ timeout: 5 }).catch(() => {});
  }

  const { createDb } = await import("../../template/packages/db/src/client.ts");
  sql = createDb(connectionUrl(LOGIN.app, dbName), { max: 1, prepare: false });
  await sql.unsafe(`SET ROLE app`);
});

after(async () => {
  if (sql) {
    await sql.end({ timeout: 5 }).catch(() => {});
    sql = null;
  }
  await closeDbHelpers();
  resetCoreTestRoles();
});

test("ghost write: insert + sleep past TX timeout → no row after abort", async () => {
  assert.ok(sql);
  assert.ok(dbName);
  await sql`DELETE FROM app.timeout_probe WHERE id = ${ROW_ID}`;

  // TX deadline shorter than the JS action race. Must be set before BEGIN
  // (withTenantFromSession); SET LOCAL inside the TX does not re-arm the timer
  // when the role-default GUC was already applied at SET ROLE.
  await sql.unsafe(`SET transaction_timeout = '1s'`);

  const core = createCore({
    ...requiredCoreDeps(),
    db: sql,
    roles: /** @type {const} */ (["member", "admin"]),
    permissions: /** @type {const} */ ({
      member: ["probe.write"],
      admin: ["probe.write"],
    }),
    publicActions: /** @type {const} */ ([]),
    // Slightly above TX deadline; DB abort is the filet (JS race is backup).
    limits: { actionTimeoutMs: 3_000 },
  });

  const write = core.defineAction({
    name: "probe.write",
    permission: "probe.write",
    input: z.object({}).strict(),
    output: z.object({ ok: z.literal(true) }),
    handler: async (_input, ctx) => {
      await ctx.tx`
        INSERT INTO app.timeout_probe (id, label)
        VALUES (${ROW_ID}, 'should-roll-back')
      `;
      await ctx.tx.unsafe(`SELECT pg_sleep(2)`);
      return { ok: true };
    },
  });

  const session = createTestSession({
    userId: USER,
    orgId: ORG,
    role: "member",
  });

  await assert.rejects(
    () => write.run({}, session),
    (err) => {
      const msg = err instanceof Error ? err.message : String(err);
      assert.ok(
        err instanceof TimeoutError ||
          /transaction timeout|canceling statement|query canceled|CONNECTION_CLOSED|connection.*closed|terminating connection|due to transaction_timeout/i.test(
            msg,
          ),
        `unexpected error: ${msg}`,
      );
      return true;
    },
  );

  // TX abort may kill the pooled connection — verify with a fresh client.
  await sql.end({ timeout: 5 }).catch(() => {});
  const { createDb } = await import("../../template/packages/db/src/client.ts");
  sql = createDb(connectionUrl(LOGIN.app, dbName), { max: 1, prepare: false });
  await sql.unsafe(`SET ROLE app`);

  const rows = await sql`
    SELECT count(*)::int AS n FROM app.timeout_probe WHERE id = ${ROW_ID}
  `;
  assert.equal(
    rows[0]?.n,
    0,
    "insert must roll back with the aborted transaction",
  );
});
