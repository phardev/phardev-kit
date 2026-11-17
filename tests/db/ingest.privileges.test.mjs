import assert from "node:assert/strict";
import { after, test } from "node:test";
import {
  closeDbHelpers,
  psqlSuper,
  resolveTestPassword,
  tryPsqlAs,
} from "../helpers/db-test.mjs";
import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();
resolveTestPassword();

const EVT = "00000000-0000-7000-8000-00000000b0e1";

after(async () => {
  await closeDbHelpers();
});

/** @param {string} value */
function normalizeBool(value) {
  if (value === "true" || value === "t") return "t";
  if (value === "false" || value === "f") return "f";
  return value;
}

test("ingest is NOLOGIN without BYPASSRLS", async () => {
  const row = await psqlSuper(`
SELECT rolcanlogin::text, rolbypassrls::text
FROM pg_roles WHERE rolname = 'ingest';
`);
  const [a, b] = row.split("|").map((p) => normalizeBool(p.trim()));
  assert.equal(`${a}|${b}`, "f|f");
});

test("ingest can INSERT inbound_event only", async () => {
  const ins = await tryPsqlAs(
    "ingest",
    `INSERT INTO app.inbound_event
       (id, service, external_event_key, raw_body, headers, status)
     VALUES
       ('${EVT}', 'probe', 'evt-1', 'cipher-raw', '{}'::jsonb, 'received');`,
  );
  assert.equal(ins.ok, true, ins.error);

  const sel = await tryPsqlAs(
    "ingest",
    `SELECT id FROM app.inbound_event WHERE id = '${EVT}';`,
  );
  assert.equal(sel.ok, false);
  assert.match(sel.error, /permission denied/i);

  const outbox = await tryPsqlAs(
    "ingest",
    `SELECT 1 FROM app.outbox LIMIT 1;`,
  );
  assert.equal(outbox.ok, false);
  assert.match(outbox.error, /permission denied/i);

  const auth = await tryPsqlAs(
    "ingest",
    `SELECT 1 FROM auth.organization LIMIT 1;`,
  );
  assert.equal(auth.ok, false);
  assert.match(auth.error, /permission denied/i);
});
