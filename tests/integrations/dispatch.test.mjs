import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import {
  createSensitiveCrypto,
  createSensitiveReadCollector,
} from "../../template/packages/db/src/crypto/index.ts";
import {
  NonRetriableError,
  createWorkerRuntime,
  dispatchClaimedRow,
} from "../../template/packages/integrations/src/index.ts";
import { testKeyProvider } from "../helpers/sinks-test.mjs";
import {
  closeDbHelpers,
  createCarrierDb,
  connectionUrl,
  LOGIN,
  psqlAs,
  psqlSuper,
  resolveTestPassword,
} from "../helpers/db-test.mjs";
import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();
resolveTestPassword();

const ORG = "00000000-0000-7000-8000-00000000d0a1";

/** @type {import("../../template/packages/db/src/client.ts").Sql | null} */
let workerSql = null;
/** @type {ReturnType<typeof testKeyProvider> | null} */
let keys = null;

before(async () => {
  workerSql = await createCarrierDb("worker");
  keys = testKeyProvider();
});

after(async () => {
  if (workerSql) await workerSql.end({ timeout: 5 });
  await closeDbHelpers();
});

/**
 * @param {string} id
 * @param {unknown} payload
 */
async function insertPending(id, payload) {
  assert.ok(keys);
  const sensitive = createSensitiveCrypto(keys, {
    reads: createSensitiveReadCollector(),
  });
  const cipher = await sensitive.encrypt(JSON.stringify(payload), {
    schema: "app",
    table: "outbox",
    column: "payload",
    rowId: id,
  });
  const lit = cipher.replaceAll("'", "''");
  // Seed org + outbox in one psqlSuper script (clone-isolation flake).
  await psqlSuper(`
INSERT INTO auth.organization (id, name, slug)
VALUES ('${ORG}', 'Dispatch Org', 'dispatch-org')
ON CONFLICT (id) DO NOTHING;
SET SESSION AUTHORIZATION ${LOGIN.worker};
SET ROLE worker;
INSERT INTO app.outbox (id, org_id, service, operation, payload, status)
VALUES ('${id}', '${ORG}', 'probe', 'send', '${lit}', 'pending')
ON CONFLICT (id) DO UPDATE
  SET payload = EXCLUDED.payload, status = 'pending',
      attempts = 0, next_attempt_at = now(),
      processing_until = NULL, last_error = NULL;
`);
}

/** @param {string} id */
async function loadPayload(id) {
  assert.ok(workerSql);
  const rows = await workerSql`
    SELECT payload FROM app.outbox WHERE id = ${id}::uuid
  `;
  return String(rows[0].payload);
}

test("dispatch marks sent on success", async () => {
  assert.ok(workerSql && keys);
  const id = "00000000-0000-7000-8000-00000000d0b1";
  await insertPending(id, { ok: true });
  const sensitive = createSensitiveCrypto(keys, {
    reads: createSensitiveReadCollector(),
  });
  const result = await dispatchClaimedRow(
    {
      sql: workerSql,
      sensitive,
      timeoutMs: 500,
      handlers: { probe: async () => undefined },
    },
    {
      id,
      org_id: ORG,
      service: "probe",
      operation: "send",
      status: "processing",
      payload: await loadPayload(id),
      attempts: 1,
    },
  );
  assert.equal(result, "sent");
  const status = await psqlAs(
    "worker",
    `SELECT status FROM app.outbox WHERE id = '${id}';`,
  );
  assert.equal(status.trim(), "sent");
});

test("NonRetriableError: last_error and outbox_dead log never keep email/NIR", async () => {
  assert.ok(workerSql && keys);
  const id = "00000000-0000-7000-8000-00000000d0b2";
  const email = "alice@example.com";
  const nir = "1850175123456";
  await insertPending(id, { x: 1 });
  const sensitive = createSensitiveCrypto(keys, {
    reads: createSensitiveReadCollector(),
  });
  /** @type {string[]} */
  const deadLogs = [];
  const result = await dispatchClaimedRow(
    {
      sql: workerSql,
      sensitive,
      timeoutMs: 500,
      onDead: (_row, error) => {
        deadLogs.push(error);
      },
      handlers: {
        probe: async ({ idempotencyKey }) => {
          assert.equal(idempotencyKey, id);
          throw new NonRetriableError(
            `reject body={"email":"${email}","nir":"${nir}"}`,
            { code: "PROVIDER_REJECT", httpStatus: 400 },
          );
        },
      },
    },
    {
      id,
      org_id: ORG,
      service: "probe",
      operation: "send",
      status: "processing",
      payload: await loadPayload(id),
      attempts: 1,
    },
  );
  assert.equal(result, "dead");
  const row = await psqlAs(
    "worker",
    `SELECT status, last_error FROM app.outbox WHERE id = '${id}';`,
  );
  const pipe = row.indexOf("|");
  const status = row.slice(0, pipe).trim();
  const lastError = row.slice(pipe + 1).trim();
  assert.equal(status, "dead");
  assert.match(lastError, /PROVIDER_REJECT/);
  assert.match(lastError, /400/);
  assert.doesNotMatch(lastError, new RegExp(email.replace(".", "\\.")));
  assert.doesNotMatch(lastError, new RegExp(nir));
  assert.equal(deadLogs.length, 1);
  assert.doesNotMatch(deadLogs[0], new RegExp(email.replace(".", "\\.")));
  assert.doesNotMatch(deadLogs[0], new RegExp(nir));
});

test("timeout on external call leaves retry with EXTERNAL_TIMEOUT", async () => {
  assert.ok(workerSql && keys);
  const id = "00000000-0000-7000-8000-00000000d0b3";
  await insertPending(id, { slow: true });
  const sensitive = createSensitiveCrypto(keys, {
    reads: createSensitiveReadCollector(),
  });
  const result = await dispatchClaimedRow(
    {
      sql: workerSql,
      sensitive,
      timeoutMs: 40,
      retry: {
        maxAttempts: 8,
        baseDelayMs: 1,
        factor: 1,
        maxDelayMs: 10,
      },
      handlers: {
        probe: async ({ signal }) => {
          await new Promise((resolve, reject) => {
            const t = setTimeout(resolve, 400);
            signal.addEventListener(
              "abort",
              () => {
                clearTimeout(t);
                reject(new Error("aborted"));
              },
              { once: true },
            );
          });
        },
      },
    },
    {
      id,
      org_id: ORG,
      service: "probe",
      operation: "send",
      status: "processing",
      payload: await loadPayload(id),
      attempts: 1,
    },
  );
  assert.equal(result, "retry");
  const row = await psqlAs(
    "worker",
    `SELECT status, last_error FROM app.outbox WHERE id = '${id}';`,
  );
  const pipe = row.indexOf("|");
  assert.equal(row.slice(0, pipe).trim(), "pending");
  assert.match(row.slice(pipe + 1), /EXTERNAL_TIMEOUT/);
});

test("tickOnce dispatches a pending row end-to-end", async () => {
  assert.ok(workerSql && keys);
  const id = "00000000-0000-7000-8000-00000000d0b4";
  await insertPending(id, { e2e: true });
  // Park other pending rows so this tick only claims `id`.
  await psqlAs(
    "worker",
    `UPDATE app.outbox SET next_attempt_at = now() + interval '1 day'
     WHERE status = 'pending' AND id <> '${id}';`,
  );
  /** @type {unknown[]} */
  const seen = [];
  const runtime = createWorkerRuntime({
    sql: workerSql,
    keyProvider: keys,
    env: { WORKER_DATABASE_URL: connectionUrl(LOGIN.worker) },
    timeoutMs: 500,
    handlers: {
      probe: async ({ payload }) => {
        seen.push(payload);
      },
    },
  });
  await runtime.tickOnce();
  assert.deepEqual(seen, [{ e2e: true }]);
  const status = await psqlAs(
    "worker",
    `SELECT status FROM app.outbox WHERE id = '${id}';`,
  );
  assert.equal(status.trim(), "sent");
});
