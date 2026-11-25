/**
 * #86 — rôles cluster-wide : bootstrap idempotent sur deux bases (forward 0009).
 */
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { adminSql } from "../../template/.kit/scripts/db-test/admin.mjs";
import { closeDbHelpers, resolveTestPassword } from "../helpers/db-test.mjs";

resolveTestPassword();

const migrationsDir = join(
  fileURLToPath(new URL("../..", import.meta.url)),
  "template/packages/db/migrations",
);

const rolesSql = readFileSync(
  join(migrationsDir, "0009_kit_roles_idempotent.sql"),
  "utf8",
);

/** @type {string[]} */
const dbsToDrop = [];

after(async () => {
  for (const name of dbsToDrop.splice(0)) {
    await adminSql(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE);`).catch(
      () => {},
    );
  }
  await closeDbHelpers();
});

/** @param {string} prefix */
async function createEmptyDatabase(prefix) {
  const name = `${prefix}_${process.pid}_${randomBytes(3).toString("hex")}`;
  await adminSql(
    `CREATE DATABASE "${name}" TEMPLATE template0;`,
  );
  dbsToDrop.push(name);
  return name;
}

/** @param {string} database */
async function assertRolesUsable(database) {
  // Via docker/trust admin (NOLOGIN carriers — SET ROLE as superuser).
  for (const role of ["app", "migrator", "lecture", "auth_svc", "worker", "ingest"]) {
    const out = await adminSql(
      `SET ROLE ${role}; SELECT current_user; RESET ROLE;`,
      database,
    );
    assert.match(String(out), new RegExp(role));
  }
}

test("0009_kit_roles_idempotent SQL guards CREATE ROLE", () => {
  assert.match(rolesSql, /IF NOT EXISTS \(SELECT 1 FROM pg_roles/);
  assert.match(rolesSql, /CREATE ROLE migrator/);
  assert.match(rolesSql, /CREATE ROLE app/);
  assert.match(rolesSql, /CREATE ROLE auth_svc/);
  assert.match(rolesSql, /CREATE ROLE worker/);
});

test("bootstrap rôles sur deux bases du même cluster, rôles utilisables dans les deux", async () => {
  const db1 = await createEmptyDatabase("kit_roles_a");
  const db2 = await createEmptyDatabase("kit_roles_b");

  // Base 1 : crée (ou no-op) les rôles cluster-wide.
  await adminSql(rolesSql, db1);
  await assertRolesUsable(db1);

  // Base 2 : mêmes rôles déjà présents au niveau cluster — doit réussir (idempotent).
  await adminSql(rolesSql, db2);
  await assertRolesUsable(db2);

  // Second passage sur chaque base : toujours no-op.
  await adminSql(rolesSql, db1);
  await adminSql(rolesSql, db2);
});
