import assert from "node:assert/strict";
import { after, test } from "node:test";
import postgres from "postgres";
import {
  cloneFileDatabase,
  dropFileDatabase,
  fileDbUrl,
} from "../../template/.kit/scripts/db-test/clone.mjs";
import { MODEL_DB_NAME } from "../../template/.kit/scripts/db-test/env.mjs";
import { syncLoginPasswords } from "../../template/.kit/scripts/db-test/sync-logins.mjs";
import {
  closeDbHelpers,
  psqlSuper,
  resolveTestPassword,
} from "../helpers/db-test.mjs";

resolveTestPassword();

/** @type {string | null} */
let clonedName = null;

after(async () => {
  if (clonedName) {
    await dropFileDatabase(clonedName);
    clonedName = null;
  }
  await closeDbHelpers();
});

test("model database exists after db:test:up", async () => {
  const out = await psqlSuper(`
SELECT datname FROM pg_database WHERE datname = '${MODEL_DB_NAME}';
`);
  assert.match(out, new RegExp(MODEL_DB_NAME));
});

test("CREATE DATABASE TEMPLATE clone per file is measured and reusable", async () => {
  await syncLoginPasswords();
  const first = await cloneFileDatabase("kit_f");
  clonedName = first.name;
  assert.ok(first.cloneMs > 0, "cloneMs should be measured");
  // Under parallel CREATE DATABASE TEMPLATE, clones queue — allow 10s ceiling.
  assert.ok(
    first.cloneMs < 10_000,
    `clone too slow: ${first.cloneMs.toFixed(1)}ms`,
  );
  console.info(`[db-test] clone ${first.name} in ${first.cloneMs.toFixed(1)}ms`);

  const sql = postgres(fileDbUrl("app", first.name), { max: 1 });
  try {
    const rows = await sql`
      SELECT nspname::text AS name
      FROM pg_namespace
      WHERE nspname = 'app'
    `;
    assert.equal(rows.length, 1);
  } finally {
    await sql.end({ timeout: 5 });
  }

  const second = await cloneFileDatabase("kit_f");
  assert.ok(second.cloneMs < 10_000, `second clone slow: ${second.cloneMs}ms`);
  console.info(
    `[db-test] clone ${second.name} in ${second.cloneMs.toFixed(1)}ms`,
  );
  await dropFileDatabase(second.name);
});
