import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createAuditWriter } from "../../template/packages/db/src/audit/index.ts";
import {
  createEnvelopeCrypto,
  createLocalKeyProvider,
  generateMasterKeyBase64,
  memoryReencryptStore,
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
const ROW_ID = "00000000-0000-7000-8000-00000000ae10";

/** @type {import("../../template/packages/db/src/client.ts").Sql | null} */
let workerSql = null;

before(async () => {
  workerSql = await createCarrierDb("worker");
});

after(async () => {
  if (workerSql) await workerSql.end({ timeout: 5 });
  await closeDbHelpers();
});

test("reencrypt job: v1 → v2 puis 2e run no-op (idempotent)", async () => {
  assert.ok(workerSql);
  const v1 = parseMasterKeyBase64(generateMasterKeyBase64());
  const v2 = parseMasterKeyBase64(generateMasterKeyBase64());
  const oldProvider = createLocalKeyProvider({
    keys: { "local-v1": v1 },
    currentKeyId: "local-v1",
  });
  const cryptoV1 = createEnvelopeCrypto(oldProvider);
  const cipher = await cryptoV1.encrypt(JSON.stringify({ n: 1 }), {
    schema: "app",
    table: "outbox",
    column: "payload",
    rowId: ROW_ID,
  });
  assert.equal(parseEnvelope(cipher).keyId, "local-v1");
  const lit = cipher.replaceAll("'", "''");

  await psqlSuper(`
INSERT INTO auth.organization (id, name, slug)
VALUES ('${ORG}', 'Reencrypt Org', 'reencrypt-org')
ON CONFLICT (id) DO NOTHING;
SET SESSION AUTHORIZATION ${LOGIN.worker};
SET ROLE worker;
INSERT INTO app.outbox (id, org_id, service, operation, payload, status)
VALUES ('${ROW_ID}', '${ORG}', 'probe', 'send', '${lit}', 'pending')
ON CONFLICT (id) DO UPDATE
  SET payload = EXCLUDED.payload, status = 'pending';
`);

  const rotated = createLocalKeyProvider({
    keys: { "local-v1": v1, "local-v2": v2 },
    currentKeyId: "local-v2",
  });
  const store = memoryReencryptStore();
  const audit = createAuditWriter(workerSql);

  const first = await runReencryptBatch({
    sql: workerSql,
    provider: rotated,
    audit,
    targets: WORKER_REENCRYPT_TARGETS.filter((t) => t.table === "outbox"),
    store,
    batchSize: 20,
  });
  assert.ok(first.reencrypted >= 1);
  assert.deepEqual(first.sourceKeyIds, ["local-v1"]);

  const rows = await workerSql`
    SELECT payload FROM app.outbox WHERE id = ${ROW_ID}::uuid
  `;
  const next = rows[0].payload;
  assert.equal(parseEnvelope(next).keyId, "local-v2");
  assert.equal(
    await createEnvelopeCrypto(rotated).decrypt(next, {
      schema: "app",
      table: "outbox",
      column: "payload",
      rowId: ROW_ID,
    }),
    JSON.stringify({ n: 1 }),
  );

  const store2 = memoryReencryptStore();
  const second = await runReencryptBatch({
    sql: workerSql,
    provider: rotated,
    audit,
    targets: WORKER_REENCRYPT_TARGETS.filter((t) => t.table === "outbox"),
    store: store2,
    batchSize: 20,
  });
  assert.equal(second.reencrypted, 0);

  const auditOut = await psqlSuper(`
SELECT action, meta->>'sensitiveRowCount' AS n,
       meta->>'keyId' AS kid, meta->>'sourceKeyId' AS src
FROM audit.audit_log
WHERE action = 'crypto.reencrypt_batch'
ORDER BY occurred_at DESC
LIMIT 2;
`);
  assert.match(auditOut, /crypto\.reencrypt_batch/);
  assert.match(auditOut, /local-v2/);
});
