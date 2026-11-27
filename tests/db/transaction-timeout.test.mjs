import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  closeDbHelpers,
  createCarrierDb,
  psqlSuper,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";
import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();
resolveTestPassword();

before(async () => {
  await syncLoginPasswords();
});

after(async () => {
  await closeDbHelpers();
});

const ROOT = join(import.meta.dirname, "../..");

test("0011_kit_transaction_timeout sets carrier GUCs (PG17+)", async () => {
  const sql = readFileSync(
    join(
      ROOT,
      "template/packages/db/migrations/0011_kit_transaction_timeout.sql",
    ),
    "utf8",
  );
  assert.match(sql, /ALTER ROLE app SET transaction_timeout = '28s'/);
  assert.match(sql, /ALTER ROLE auth_svc SET transaction_timeout = '28s'/);
  assert.match(sql, /ALTER ROLE worker SET transaction_timeout = '298s'/);
  assert.match(sql, /PG17/);

  const rows = await psqlSuper(`
SELECT r.rolname, c.setconfig
FROM pg_roles r
JOIN pg_db_role_setting c ON c.setrole = r.oid
WHERE r.rolname IN ('app', 'auth_svc', 'worker')
ORDER BY r.rolname;
`);
  assert.match(rows, /app\|.*transaction_timeout=28s/);
  assert.match(rows, /auth_svc\|.*transaction_timeout=28s/);
  assert.match(rows, /worker\|.*transaction_timeout=298s/);
});

test("login disposable roles mirror transaction_timeout after bootstrap", async () => {
  const rows = await psqlSuper(`
SELECT r.rolname, c.setconfig
FROM pg_roles r
JOIN pg_db_role_setting c ON c.setrole = r.oid
WHERE r.rolname IN ('kit_app', 'kit_auth', 'kit_worker')
ORDER BY r.rolname;
`);
  assert.match(rows, /kit_app\|.*transaction_timeout=28s/);
  assert.match(rows, /kit_auth\|.*transaction_timeout=28s/);
  assert.match(rows, /kit_worker\|.*transaction_timeout=298s/);
});

test("app role: short transaction_timeout aborts pg_sleep", async () => {
  const sql = await createCarrierDb("app", { prepare: false });
  try {
    // Session-level SET before BEGIN re-arms the timer. SET LOCAL inside an
    // open TX does not (role-default GUC already armed at SET ROLE).
    await sql.unsafe(`SET transaction_timeout = '1s'`);
    await assert.rejects(
      () =>
        sql.begin(async (tx) => {
          await tx.unsafe(`SELECT pg_sleep(2)`);
        }),
      (err) => {
        const msg = err instanceof Error ? err.message : String(err);
        assert.match(
          msg,
          /transaction timeout|canceling statement|query canceled|CONNECTION_CLOSED|connection.*closed|terminating connection/i,
        );
        return true;
      },
    );
  } finally {
    await sql.end({ timeout: 5 }).catch(() => {});
  }
});
