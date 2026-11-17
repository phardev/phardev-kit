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

const ORG_A = "00000000-0000-7000-8000-00000000a0a1";
const ORG_B = "00000000-0000-7000-8000-00000000a0b1";
const OUT_A = "00000000-0000-7000-8000-00000000a0a2";
const OUT_B = "00000000-0000-7000-8000-00000000a0b2";
const RUN_ID = "00000000-0000-7000-8000-00000000a0c1";

/** @param {string} value */
function normalizeBool(value) {
  if (value === "true" || value === "t") return "t";
  if (value === "false" || value === "f") return "f";
  return value;
}

after(async () => {
  await closeDbHelpers();
});

test("worker is NOLOGIN without BYPASSRLS", async () => {
  const row = await psqlSuper(`
SELECT rolcanlogin::text, rolbypassrls::text
FROM pg_roles WHERE rolname = 'worker';
`);
  const [a, b] = row.split("|").map((p) => normalizeBool(p.trim()));
  assert.equal(`${a}|${b}`, "f|f");
});

test("worker reads outbox across tenants", async () => {
  await psqlSuper(`
INSERT INTO auth.organization (id, name, slug)
VALUES
  ('${ORG_A}', 'Worker A', 'worker-a'),
  ('${ORG_B}', 'Worker B', 'worker-b')
ON CONFLICT (id) DO NOTHING;
`);

  const rows = await psqlAs(
    "worker",
    `
INSERT INTO app.outbox (id, org_id, service, operation, payload, status)
VALUES
  ('${OUT_A}', '${ORG_A}', 'probe', 'send', 'cipher-a', 'pending'),
  ('${OUT_B}', '${ORG_B}', 'probe', 'send', 'cipher-b', 'pending')
ON CONFLICT (id) DO NOTHING;
SELECT id::text FROM app.outbox WHERE id IN ('${OUT_A}', '${OUT_B}') ORDER BY 1;
`,
  );
  assert.match(rows, new RegExp(OUT_A), rows);
  assert.match(rows, new RegExp(OUT_B), rows);
});

test("worker can INSERT analytics.worker_run", async () => {
  const ins = await tryPsqlAs(
    "worker",
    `INSERT INTO analytics.worker_run (id, note) VALUES ('${RUN_ID}', 'ok');`,
  );
  assert.equal(ins.ok, true, ins.error);
});

test("worker cannot read auth (organization included)", async () => {
  for (const sql of [
    `SELECT 1 FROM auth.organization LIMIT 1`,
    `SELECT email FROM auth."user" LIMIT 1`,
  ]) {
    const denied = await tryPsqlAs("worker", sql);
    assert.equal(denied.ok, false, sql);
    assert.match(denied.error, /permission denied/i, denied.error);
  }
});

test("app cannot see other tenant outbox under RLS", async () => {
  await psqlSuper(`
INSERT INTO auth.organization (id, name, slug)
VALUES
  ('${ORG_A}', 'Worker A', 'worker-a'),
  ('${ORG_B}', 'Worker B', 'worker-b')
ON CONFLICT (id) DO NOTHING;
`);
  await psqlAs(
    "worker",
    `
INSERT INTO app.outbox (id, org_id, service, operation, payload, status)
VALUES
  ('${OUT_A}', '${ORG_A}', 'probe', 'send', 'cipher-a', 'pending'),
  ('${OUT_B}', '${ORG_B}', 'probe', 'send', 'cipher-b', 'pending')
ON CONFLICT (id) DO NOTHING;
`,
  );

  const rows = await psqlAs(
    "app",
    `
BEGIN;
SELECT set_config('app.org_id', '${ORG_A}', true);
SELECT set_config('app.role', 'admin', true);
SELECT id::text FROM app.outbox WHERE id = '${OUT_B}';
COMMIT;
`,
  );
  assert.doesNotMatch(rows, new RegExp(OUT_B));
});
