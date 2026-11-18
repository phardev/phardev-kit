import assert from "node:assert/strict";
import { after, test } from "node:test";
import {
  LOGIN,
  closeDbHelpers,
  psqlAs,
  psqlSuper,
  resolveTestPassword,
  tryPsqlAs,
} from "../helpers/db-test.mjs";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

resolveTestPassword();

after(async () => {
  await closeDbHelpers();
});

test("carrier roles are NOLOGIN; app/auth_svc/worker/ingest have no BYPASSRLS", async () => {
  const rows = await psqlSuper(`
SELECT rolname, rolcanlogin::text, rolbypassrls::text
FROM pg_roles
WHERE rolname IN ('migrator', 'app', 'lecture', 'auth_svc', 'worker', 'ingest')
ORDER BY rolname;
`);
  const parsed = rows
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [rolname, rolcanlogin, rolbypassrls] = line.split("|");
      return {
        rolname,
        rolcanlogin: normalizeBool(rolcanlogin),
        rolbypassrls: normalizeBool(rolbypassrls),
      };
    });

  assert.deepEqual(parsed, [
    { rolname: "app", rolcanlogin: "f", rolbypassrls: "f" },
    { rolname: "auth_svc", rolcanlogin: "f", rolbypassrls: "f" },
    { rolname: "ingest", rolcanlogin: "f", rolbypassrls: "f" },
    { rolname: "lecture", rolcanlogin: "f", rolbypassrls: "f" },
    { rolname: "migrator", rolcanlogin: "f", rolbypassrls: "f" },
    { rolname: "worker", rolcanlogin: "f", rolbypassrls: "f" },
  ]);
});

/** @param {string} value */
function normalizeBool(value) {
  if (value === "true" || value === "t") return "t";
  if (value === "false" || value === "f") return "f";
  return value;
}

test("six schemas: five owned by migrator, auth by auth_svc; public revoked", async () => {
  const schemas = await psqlSuper(`
SELECT nspname, pg_get_userbyid(nspowner)
FROM pg_namespace
WHERE nspname IN ('app', 'ref', 'import', 'analytics', 'audit', 'auth')
ORDER BY nspname;
`);
  assert.match(schemas, /analytics\|migrator/);
  assert.match(schemas, /app\|migrator/);
  assert.match(schemas, /audit\|migrator/);
  assert.match(schemas, /auth\|auth_svc/);
  assert.match(schemas, /import\|migrator/);
  assert.match(schemas, /ref\|migrator/);

  const publicPrivs = await psqlSuper(`
SET SESSION AUTHORIZATION ${LOGIN.app};
SELECT has_schema_privilege('public', 'USAGE') AS u,
       has_schema_privilege('public', 'CREATE') AS c;
`);
  assert.equal(
    normalizeBool(publicPrivs.split("|")[0] ?? "") +
      "|" +
      normalizeBool(publicPrivs.split("|")[1] ?? ""),
    "f|f",
    `PUBLIC/app still has rights on schema public: ${publicPrivs}`,
  );
});

test("app cannot CREATE TABLE", async () => {
  const result = await tryPsqlAs(
    "app",
    `CREATE TABLE app.should_fail (id uuid PRIMARY KEY);`,
  );
  assert.equal(result.ok, false);
  assert.match(result.error, /permission denied|must be owner/i);
});

test("after bootstrap, migrator-created tables get exact default privileges", async () => {
  await psqlAs(
    "migrator",
    `
CREATE TABLE app.probe_app (
  id uuid PRIMARY KEY
);
CREATE TABLE ref.probe_ref (
  id uuid PRIMARY KEY,
  label text NOT NULL
);
CREATE TABLE import.probe_import (
  id uuid PRIMARY KEY
);
CREATE TABLE audit.probe_audit (
  id uuid PRIMARY KEY,
  note text NOT NULL
);
CREATE TABLE analytics.probe_analytics (
  id uuid PRIMARY KEY
);
INSERT INTO app.probe_app (id) VALUES ('00000000-0000-7000-8000-000000000010');
INSERT INTO ref.probe_ref (id, label)
  VALUES ('00000000-0000-7000-8000-000000000030', 'ref-seed');
INSERT INTO import.probe_import (id) VALUES ('00000000-0000-7000-8000-000000000040');
INSERT INTO audit.probe_audit (id, note)
  VALUES ('00000000-0000-7000-8000-000000000001', 'seed');
INSERT INTO analytics.probe_analytics (id)
  VALUES ('00000000-0000-7000-8000-000000000020');
`,
  );

  const appInsert = await tryPsqlAs(
    "app",
    `INSERT INTO app.probe_app (id) VALUES ('00000000-0000-7000-8000-000000000011');`,
  );
  assert.equal(appInsert.ok, true, appInsert.error);

  const refSelect = await tryPsqlAs(
    "app",
    `SELECT id FROM ref.probe_ref LIMIT 1;`,
  );
  assert.equal(refSelect.ok, true, refSelect.error);
  for (const sql of [
    `INSERT INTO ref.probe_ref (id, label) VALUES ('00000000-0000-7000-8000-000000000031', 'x')`,
    `UPDATE ref.probe_ref SET label = 'y' WHERE id = '00000000-0000-7000-8000-000000000030'`,
    `DELETE FROM ref.probe_ref WHERE id = '00000000-0000-7000-8000-000000000030'`,
  ]) {
    const denied = await tryPsqlAs("app", sql);
    assert.equal(denied.ok, false, sql);
    assert.match(denied.error, /permission denied/i);
  }

  const auditInsert = await tryPsqlAs(
    "app",
    `INSERT INTO audit.probe_audit (id, note)
       VALUES ('00000000-0000-7000-8000-000000000002', 'from-app');`,
  );
  assert.equal(auditInsert.ok, true, auditInsert.error);

  const auditUpdate = await tryPsqlAs(
    "app",
    `UPDATE audit.probe_audit SET note = 'x' WHERE id = '00000000-0000-7000-8000-000000000001';`,
  );
  assert.equal(auditUpdate.ok, false);
  assert.match(auditUpdate.error, /permission denied/i);

  const auditDelete = await tryPsqlAs(
    "app",
    `DELETE FROM audit.probe_audit WHERE id = '00000000-0000-7000-8000-000000000001';`,
  );
  assert.equal(auditDelete.ok, false);
  assert.match(auditDelete.error, /permission denied/i);

  const analyticsInsert = await tryPsqlAs(
    "app",
    `INSERT INTO analytics.probe_analytics (id)
       VALUES ('00000000-0000-7000-8000-000000000021');`,
  );
  assert.equal(analyticsInsert.ok, false);
  assert.match(analyticsInsert.error, /permission denied/i);

  for (const table of [
    "app.probe_app",
    "ref.probe_ref",
    "import.probe_import",
    "analytics.probe_analytics",
    "audit.probe_audit",
  ]) {
    const sel = await tryPsqlAs("lecture", `SELECT 1 FROM ${table} LIMIT 1;`);
    assert.equal(sel.ok, true, `${table}: ${sel.error}`);
  }

  for (const sql of [
    `INSERT INTO app.probe_app (id) VALUES ('00000000-0000-7000-8000-000000000012')`,
    `UPDATE app.probe_app SET id = id WHERE false`,
    `DELETE FROM app.probe_app WHERE false`,
    `INSERT INTO ref.probe_ref (id, label) VALUES ('00000000-0000-7000-8000-000000000032', 'x')`,
    `INSERT INTO import.probe_import (id) VALUES ('00000000-0000-7000-8000-000000000041')`,
    `INSERT INTO analytics.probe_analytics (id) VALUES ('00000000-0000-7000-8000-000000000022')`,
    `INSERT INTO audit.probe_audit (id, note) VALUES ('00000000-0000-7000-8000-000000000003', 'x')`,
    `CREATE TABLE app.lecture_should_fail (id uuid PRIMARY KEY)`,
  ]) {
    const denied = await tryPsqlAs("lecture", sql);
    assert.equal(denied.ok, false, sql);
    assert.match(denied.error, /permission denied|must be owner/i);
  }

  // Unique aliases required: postgres.js row objects collapse duplicate column names.
  const privs = await psqlSuper(`
SET SESSION AUTHORIZATION ${LOGIN.app};
SELECT
  has_table_privilege('app.probe_app', 'SELECT')::text AS app_sel,
  has_table_privilege('app.probe_app', 'INSERT')::text AS app_ins,
  has_table_privilege('app.probe_app', 'UPDATE')::text AS app_upd,
  has_table_privilege('app.probe_app', 'DELETE')::text AS app_del,
  has_table_privilege('app.probe_app', 'TRUNCATE')::text AS app_trunc,
  has_table_privilege('ref.probe_ref', 'SELECT')::text AS ref_sel,
  has_table_privilege('ref.probe_ref', 'INSERT')::text AS ref_ins,
  has_table_privilege('ref.probe_ref', 'UPDATE')::text AS ref_upd,
  has_table_privilege('ref.probe_ref', 'DELETE')::text AS ref_del,
  has_table_privilege('audit.probe_audit', 'SELECT')::text AS audit_sel,
  has_table_privilege('audit.probe_audit', 'INSERT')::text AS audit_ins,
  has_table_privilege('audit.probe_audit', 'UPDATE')::text AS audit_upd,
  has_table_privilege('audit.probe_audit', 'DELETE')::text AS audit_del,
  has_table_privilege('analytics.probe_analytics', 'SELECT')::text AS an_sel,
  has_table_privilege('analytics.probe_analytics', 'INSERT')::text AS an_ins;
`);
  const normalized = privs
    .split("|")
    .map((p) => normalizeBool(p))
    .join("|");
  assert.equal(
    normalized,
    "t|t|t|t|f|t|f|f|f|f|t|f|f|t|f",
    `unexpected privilege bitmap: ${privs}`,
  );
});

test("app cannot enable BYPASSRLS on itself", async () => {
  const result = await tryPsqlAs("app", `ALTER ROLE app BYPASSRLS;`);
  assert.equal(result.ok, false);
});
