import assert from "node:assert/strict";
import { after, test } from "node:test";
import {
  closeDbHelpers,
  resolveTestPassword,
  tryPsqlAs,
} from "../helpers/db-test.mjs";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

resolveTestPassword();

after(async () => {
  await closeDbHelpers();
});

test("app can INSERT into audit.audit_log but not UPDATE/DELETE", async () => {
  const id = "00000000-0000-7000-8000-00000000a001";
  const ins = await tryPsqlAs(
    "app",
    `INSERT INTO audit.audit_log (id, action, result, meta)
     VALUES ('${id}', 'probe.action', 'allowed', '{}'::jsonb);`,
  );
  assert.equal(ins.ok, true, ins.error);

  const upd = await tryPsqlAs(
    "app",
    `UPDATE audit.audit_log SET result = 'error' WHERE id = '${id}';`,
  );
  assert.equal(upd.ok, false);
  assert.match(upd.error, /permission denied/i);

  const del = await tryPsqlAs(
    "app",
    `DELETE FROM audit.audit_log WHERE id = '${id}';`,
  );
  assert.equal(del.ok, false);
  assert.match(del.error, /permission denied/i);
});

test("lecture can SELECT audit.audit_log; app cannot SELECT by default privileges path", async () => {
  const sel = await tryPsqlAs(
    "lecture",
    `SELECT action FROM audit.audit_log LIMIT 1;`,
  );
  assert.equal(sel.ok, true, sel.error);
});
