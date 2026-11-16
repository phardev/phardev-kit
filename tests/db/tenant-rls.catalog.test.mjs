import assert from "node:assert/strict";
import { after, test } from "node:test";
import {
  evaluateTenantRlsCatalog,
  TENANT_RLS_CATALOG_SQL,
} from "../../template/packages/db/src/assert-tenant-rls-catalog.ts";
import {
  closeDbHelpers,
  psqlAs,
  psqlSuper,
  resolveTestPassword,
} from "../helpers/db-test.mjs";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

resolveTestPassword();

after(async () => {
  await closeDbHelpers();
});

/**
 * @param {string} tableName
 */
async function catalogRowsFor(tableName) {
  const raw = await psqlSuper(TENANT_RLS_CATALOG_SQL);
  return raw
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [
        schema_name,
        table_name,
        relrowsecurity,
        relforcerowsecurity,
        policy_count,
      ] = line.split("|");
      return {
        schema_name,
        table_name,
        relrowsecurity: relrowsecurity === "t" || relrowsecurity === "true",
        relforcerowsecurity:
          relforcerowsecurity === "t" || relforcerowsecurity === "true",
        policy_count: Number(policy_count),
      };
    })
    .filter((r) => r.table_name === tableName);
}

test("FORCE RLS catalog: table with org_id without ENABLE+FORCE+policy fails", async () => {
  await psqlAs(
    "migrator",
    `
DROP TABLE IF EXISTS app.rls_catalog_bad;
CREATE TABLE app.rls_catalog_bad (
  id uuid PRIMARY KEY,
  org_id uuid NOT NULL
);
`,
  );

  const result = evaluateTenantRlsCatalog(
    await catalogRowsFor("rls_catalog_bad"),
  );
  assert.equal(result.ok, false);
  assert.ok(
    result.issues.some((i) => /relrowsecurity|ENABLED/i.test(i.message)),
  );
  assert.ok(
    result.issues.some((i) => /relforcerowsecurity|FORCED/i.test(i.message)),
  );
  assert.ok(result.issues.some((i) => /pg_policies|policy/i.test(i.message)));

  await psqlAs("migrator", `DROP TABLE IF EXISTS app.rls_catalog_bad;`);
});

test("FORCE RLS catalog: ENABLE + FORCE + policy is compliant", async () => {
  await psqlAs(
    "migrator",
    `
DROP TABLE IF EXISTS app.rls_catalog_ok;
CREATE TABLE app.rls_catalog_ok (
  id uuid PRIMARY KEY,
  org_id uuid NOT NULL
);
ALTER TABLE app.rls_catalog_ok ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.rls_catalog_ok FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON app.rls_catalog_ok
  FOR ALL
  USING (org_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (org_id = nullif(current_setting('app.org_id', true), '')::uuid);
`,
  );

  const result = evaluateTenantRlsCatalog(
    await catalogRowsFor("rls_catalog_ok"),
  );
  assert.equal(result.ok, true, JSON.stringify(result.issues));
  assert.deepEqual(result.issues, []);

  await psqlAs("migrator", `DROP TABLE IF EXISTS app.rls_catalog_ok;`);
});

test("#24 catalog: FK to auth.organization without org_id column is tenant", async () => {
  await psqlAs(
    "migrator",
    `
DROP TABLE IF EXISTS app.rls_catalog_fk;
CREATE TABLE app.rls_catalog_fk (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES auth.organization(id)
);
`,
  );

  const rows = await catalogRowsFor("rls_catalog_fk");
  assert.equal(rows.length, 1, "FK to auth.organization must appear in catalog");
  const result = evaluateTenantRlsCatalog(rows);
  assert.equal(result.ok, false);
  assert.ok(result.issues.some((i) => /ENABLED|relrowsecurity/i.test(i.message)));

  await psqlAs("migrator", `DROP TABLE IF EXISTS app.rls_catalog_fk;`);
});

test("#24 catalog: table without org_id and without org FK is ignored", async () => {
  await psqlAs(
    "migrator",
    `
DROP TABLE IF EXISTS app.rls_catalog_ref;
CREATE TABLE app.rls_catalog_ref (
  id uuid PRIMARY KEY,
  code text NOT NULL
);
`,
  );

  const rows = await catalogRowsFor("rls_catalog_ref");
  assert.equal(rows.length, 0);

  await psqlAs("migrator", `DROP TABLE IF EXISTS app.rls_catalog_ref;`);
});
