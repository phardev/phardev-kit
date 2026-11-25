/**
 * #86 — CREATE ROLE must no-op when roles already exist (shared cluster).
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { closeDbHelpers, psqlSuper, resolveTestPassword } from "../helpers/db-test.mjs";
import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();
resolveTestPassword();

after(async () => {
  await closeDbHelpers();
});

const migrationsDir = join(
  fileURLToPath(new URL("../..", import.meta.url)),
  "template/packages/db/migrations",
);

/** @param {string} tag */
function roleDoBlocks(tag) {
  const body = readFileSync(join(migrationsDir, `${tag}.sql`), "utf8");
  const blocks = body.match(/DO \$\$[\s\S]*?END \$\$;/g) ?? [];
  assert.ok(blocks.length > 0, `${tag} must use DO $$ … CREATE ROLE`);
  for (const b of blocks) {
    assert.match(b, /IF NOT EXISTS \(SELECT 1 FROM pg_roles/);
    assert.match(b, /CREATE ROLE/);
  }
  return blocks.join("\n");
}

test("0000 / 0001 / 0007 CREATE ROLE are guarded (SQL shape)", () => {
  roleDoBlocks("0000_bootstrap");
  roleDoBlocks("0001_auth_schema");
  roleDoBlocks("0007_integrations_worker");
});

test("re-running role DO blocks on cluster with roles already present succeeds", async () => {
  const sql = [
    roleDoBlocks("0000_bootstrap"),
    roleDoBlocks("0001_auth_schema"),
    roleDoBlocks("0007_integrations_worker"),
  ].join("\n");
  // Disposable model already has these roles — second apply must be no-op.
  await psqlSuper(sql);
  await psqlSuper(sql);
});
