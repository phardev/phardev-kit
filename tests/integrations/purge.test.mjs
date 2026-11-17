import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { purgeProcessedInboundRaw } from "../../template/packages/integrations/src/worker/scheduled.ts";
import {
  closeDbHelpers,
  createCarrierDb,
  psqlAs,
  resolveTestPassword,
} from "../helpers/db-test.mjs";
import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();
resolveTestPassword();

const ID = "00000000-0000-7000-8000-00000000f0a1";

/** @type {import("../../template/packages/db/src/client.ts").Sql | null} */
let workerSql = null;

before(async () => {
  workerSql = await createCarrierDb("worker");
});

after(async () => {
  if (workerSql) await workerSql.end({ timeout: 5 });
  await closeDbHelpers();
});

test("purge clears raw_body on old processed inbound events", async () => {
  assert.ok(workerSql);
  await workerSql`
    INSERT INTO app.inbound_event (
      id, service, external_event_key, raw_body, headers, status,
      received_at, processed_at
    ) VALUES (
      ${ID}::uuid,
      'probe',
      'purge-evt-1',
      'cipher-should-clear',
      ${workerSql.json({ "x-event-id": "purge-evt-1" })},
      'processed',
      now() - interval '30 days',
      now() - interval '20 days'
    )
    ON CONFLICT (service, external_event_key) DO UPDATE
      SET raw_body = 'cipher-should-clear',
          status = 'processed',
          processed_at = now() - interval '20 days'
  `;

  const purged = await purgeProcessedInboundRaw({
    sql: workerSql,
    inboundRawRetentionDays: 14,
  });
  assert.ok(purged >= 1);

  const body = await psqlAs(
    "worker",
    `SELECT raw_body FROM app.inbound_event WHERE id = '${ID}';`,
  );
  assert.equal(body.trim(), "");
});
