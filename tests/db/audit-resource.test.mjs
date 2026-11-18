import assert from "node:assert/strict";
import { after, test } from "node:test";
import {
  createAuditWriter,
  createDb,
  parseAuditResource,
} from "../../template/packages/db/src/index.ts";
import {
  closeDbHelpers,
  connectionUrl,
  LOGIN,
  resolveTestPassword,
  syncLoginPasswords,
  tryPsqlAs,
} from "../helpers/db-test.mjs";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

resolveTestPassword();

after(async () => {
  await closeDbHelpers();
});

test("parseAuditResource accepts schema.table(.column) only", () => {
  assert.equal(parseAuditResource("app.patients"), "app.patients");
  assert.equal(parseAuditResource("app.patients.nir"), "app.patients.nir");
  assert.equal(parseAuditResource(null), null);
  assert.throws(() => parseAuditResource("free text"), /schema\.table/);
  assert.throws(() => parseAuditResource("Patients"), /schema\.table/);
});

test("audit writer and CHECK reject free-form resource", async () => {
  await syncLoginPasswords();
  const db = createDb(connectionUrl(LOGIN.app));
  const audit = createAuditWriter(db);
  await assert.rejects(
    () =>
      audit.write({
        action: "probe",
        result: "allowed",
        resource: "not a resource",
      }),
    /schema\.table|invalid/i,
  );

  const bad = await tryPsqlAs(
    "app",
    `INSERT INTO audit.audit_log (id, action, result, resource, meta)
     VALUES ('00000000-0000-7000-8000-00000000f001', 'probe', 'allowed', 'FREE FORM', '{}'::jsonb);`,
  );
  assert.equal(bad.ok, false);
  assert.match(bad.error, /check|violates|audit_log_resource/i);

  await db.end({ timeout: 5 });
});
