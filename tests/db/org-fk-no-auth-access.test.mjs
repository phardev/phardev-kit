import assert from "node:assert/strict";
import { after, test } from "node:test";
import {
  closeDbHelpers,
  psqlAs,
  psqlSuper,
  resolveTestPassword,
  tryPsqlAs,
} from "../helpers/db-test.mjs";
import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();
resolveTestPassword();

const ORG = "00000000-0000-7000-8000-00000000f0a1";
const OUT_APP = "00000000-0000-7000-8000-00000000f0a2";
const OUT_WORKER = "00000000-0000-7000-8000-00000000f0a3";
const OUT_BAD = "00000000-0000-7000-8000-00000000f0a4";
const MISSING_ORG = "00000000-0000-7000-8000-00000000f0ff";

after(async () => {
  await closeDbHelpers();
});

test("(a) app and worker insert outbox with valid org_id", async () => {
  await psqlSuper(`
INSERT INTO auth.organization (id, name, slug)
VALUES ('${ORG}', 'Fk Org', 'fk-org')
ON CONFLICT (id) DO NOTHING;
`);

  const appIns = await tryPsqlAs(
    "app",
    `
BEGIN;
SELECT set_config('app.org_id', '${ORG}', true);
SELECT set_config('app.role', 'admin', true);
INSERT INTO app.outbox (id, org_id, service, operation, payload, status)
VALUES ('${OUT_APP}', '${ORG}', 'probe', 'send', 'cipher', 'pending');
COMMIT;
`,
  );
  assert.equal(appIns.ok, true, appIns.error);

  const workerIns = await tryPsqlAs(
    "worker",
    `
INSERT INTO app.outbox (id, org_id, service, operation, payload, status)
VALUES ('${OUT_WORKER}', '${ORG}', 'probe', 'send', 'cipher', 'pending');
`,
  );
  assert.equal(workerIns.ok, true, workerIns.error);
});

test("(b) nonexistent org_id rejected by FK", async () => {
  const denied = await tryPsqlAs(
    "worker",
    `
INSERT INTO app.outbox (id, org_id, service, operation, payload, status)
VALUES ('${OUT_BAD}', '${MISSING_ORG}', 'probe', 'send', 'cipher', 'pending');
`,
  );
  assert.equal(denied.ok, false);
  assert.match(denied.error, /foreign key|not present/i);
});

test("(c) app and worker cannot read auth", async () => {
  for (const carrier of /** @type {const} */ (["app", "worker"])) {
    for (const sql of [
      `SELECT 1 FROM auth.organization LIMIT 1`,
      `SELECT email FROM auth."user" LIMIT 1`,
      `SELECT has_schema_privilege('auth', 'USAGE')::text`,
    ]) {
      if (sql.includes("has_schema_privilege")) {
        const out = await psqlAs(carrier, sql);
        assert.equal(
          out.trim() === "f" || out.trim() === "false",
          true,
          `${carrier} still has auth USAGE: ${out}`,
        );
        continue;
      }
      const denied = await tryPsqlAs(carrier, sql);
      assert.equal(denied.ok, false, `${carrier}: ${sql}`);
      assert.match(denied.error, /permission denied/i, denied.error);
    }
  }
});
