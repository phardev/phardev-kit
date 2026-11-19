import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createAuditWriter } from "../../template/packages/db/src/audit/index.ts";
import {
  createEnvelopeCrypto,
  createLocalKeyProvider,
  generateMasterKeyBase64,
  parseEnvelope,
  parseMasterKeyBase64,
  runReencryptBatch,
  WORKER_REENCRYPT_TARGETS,
} from "../../template/packages/db/src/crypto/index.ts";
import {
  closeDbHelpers,
  createCarrierDb,
  LOGIN,
  psqlSuper,
  resolveTestPassword,
} from "../helpers/db-test.mjs";
import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();
resolveTestPassword();

const ORG = "00000000-0000-7000-8000-00000000ae01";
const ROW_IDS = [
  "00000000-0000-7000-8000-00000000ae10",
  "00000000-0000-7000-8000-00000000ae11",
  "00000000-0000-7000-8000-00000000ae12",
  "00000000-0000-7000-8000-00000000ae13",
  "00000000-0000-7000-8000-00000000ae14",
];

/** @type {import("../../template/packages/db/src/client.ts").Sql | null} */
let workerSql = null;

before(async () => {
  workerSql = await createCarrierDb("worker");
});

after(async () => {
  if (workerSql) await workerSql.end({ timeout: 5 });
  await closeDbHelpers();
});

const outboxTargets = () =>
  WORKER_REENCRYPT_TARGETS.filter((t) => t.table === "outbox");

async function seedOutboxRows(cryptoV1, payloads) {
  await psqlSuper(`
INSERT INTO auth.organization (id, name, slug)
VALUES ('${ORG}', 'Reencrypt Org', 'reencrypt-org')
ON CONFLICT (id) DO NOTHING;
`);
  for (let i = 0; i < ROW_IDS.length; i++) {
    const id = ROW_IDS[i];
    const cipher = await cryptoV1.encrypt(payloads[i], {
      schema: "app",
      table: "outbox",
      column: "payload",
      rowId: id,
    });
    assert.equal(parseEnvelope(cipher).keyId, "local-v1");
    const lit = cipher.replaceAll("'", "''");
    await psqlSuper(`
SET SESSION AUTHORIZATION ${LOGIN.worker};
SET ROLE worker;
INSERT INTO app.outbox (id, org_id, service, operation, payload, status)
VALUES ('${id}', '${ORG}', 'probe', 'send', '${lit}', 'pending')
ON CONFLICT (id) DO UPDATE
  SET payload = EXCLUDED.payload, status = 'pending';
`);
  }
}

test("reencrypt job: v1 → v2 puis 2e run no-op (idempotent)", async () => {
  assert.ok(workerSql);
  const v1 = parseMasterKeyBase64(generateMasterKeyBase64());
  const v2 = parseMasterKeyBase64(generateMasterKeyBase64());
  const oldProvider = createLocalKeyProvider({
    keys: { "local-v1": v1 },
    currentKeyId: "local-v1",
  });
  const cryptoV1 = createEnvelopeCrypto(oldProvider);
  const payloads = ROW_IDS.map((_, i) => JSON.stringify({ n: i }));
  await seedOutboxRows(cryptoV1, payloads);

  const rotated = createLocalKeyProvider({
    keys: { "local-v1": v1, "local-v2": v2 },
    currentKeyId: "local-v2",
  });
  const audit = createAuditWriter(workerSql);

  const first = await runReencryptBatch({
    sql: workerSql,
    provider: rotated,
    audit,
    targets: outboxTargets(),
    batchSize: 20,
  });
  assert.equal(first.reencrypted, ROW_IDS.length);
  assert.deepEqual(first.sourceKeyIds, ["local-v1"]);
  assert.equal(first.sourceKeyCounts["local-v1"], ROW_IDS.length);

  for (const id of ROW_IDS) {
    const rows = await workerSql`
      SELECT payload FROM app.outbox WHERE id = ${id}::uuid
    `;
    assert.equal(parseEnvelope(rows[0].payload).keyId, "local-v2");
  }

  const second = await runReencryptBatch({
    sql: workerSql,
    provider: rotated,
    audit,
    targets: outboxTargets(),
    batchSize: 20,
  });
  assert.equal(second.reencrypted, 0);
  assert.equal(second.done, true);

  const auditOut = await psqlSuper(`
SELECT action, meta->>'sensitiveRowCount' AS n,
       meta->>'keyId' AS kid, meta->'sourceKeyCounts' AS src
FROM audit.audit_log
WHERE action = 'crypto.reencrypt_batch'
ORDER BY occurred_at DESC
LIMIT 2;
`);
  assert.match(auditOut, /crypto\.reencrypt_batch/);
  assert.match(auditOut, /local-v2/);
  assert.match(auditOut, /local-v1/);
});

test("reencrypt job: interruption après N lots → relance traite seulement le reste", async () => {
  assert.ok(workerSql);
  const v1 = parseMasterKeyBase64(generateMasterKeyBase64());
  const v2 = parseMasterKeyBase64(generateMasterKeyBase64());
  const cryptoV1 = createEnvelopeCrypto(
    createLocalKeyProvider({
      keys: { "local-v1": v1 },
      currentKeyId: "local-v1",
    }),
  );
  const payloads = ROW_IDS.map((_, i) => JSON.stringify({ resume: i }));
  await seedOutboxRows(cryptoV1, payloads);

  const rotated = createLocalKeyProvider({
    keys: { "local-v1": v1, "local-v2": v2 },
    currentKeyId: "local-v2",
  });
  const audit = createAuditWriter(workerSql);
  const batchSize = 2;

  // Simulate interrupt after first batch (no in-memory checkpoint).
  const batch1 = await runReencryptBatch({
    sql: workerSql,
    provider: rotated,
    audit,
    targets: outboxTargets(),
    batchSize,
  });
  assert.equal(batch1.reencrypted, batchSize);
  assert.equal(batch1.done, false);

  const afterFirst = await workerSql`
    SELECT id, payload FROM app.outbox
    WHERE id = ANY(${ROW_IDS}::uuid[])
  `;
  const stillV1 = afterFirst.filter(
    (r) => parseEnvelope(r.payload).keyId === "local-v1",
  );
  const alreadyV2 = afterFirst.filter(
    (r) => parseEnvelope(r.payload).keyId === "local-v2",
  );
  assert.equal(alreadyV2.length, batchSize);
  assert.equal(stillV1.length, ROW_IDS.length - batchSize);

  // Fresh process: no store — resume by state (keyId ≠ current).
  let total = batch1.reencrypted;
  let done = false;
  let guard = 0;
  while (!done && guard < 10) {
    guard += 1;
    const next = await runReencryptBatch({
      sql: workerSql,
      provider: rotated,
      audit,
      targets: outboxTargets(),
      batchSize,
    });
    total += next.reencrypted;
    done = next.done;
  }

  assert.equal(total, ROW_IDS.length);
  assert.equal(done, true);

  const finalRows = await workerSql`
    SELECT payload FROM app.outbox WHERE id = ANY(${ROW_IDS}::uuid[])
  `;
  for (const row of finalRows) {
    assert.equal(parseEnvelope(row.payload).keyId, "local-v2");
  }

  // Extra run must not rewrite again.
  const noop = await runReencryptBatch({
    sql: workerSql,
    provider: rotated,
    audit,
    targets: outboxTargets(),
    batchSize,
  });
  assert.equal(noop.reencrypted, 0);
});
