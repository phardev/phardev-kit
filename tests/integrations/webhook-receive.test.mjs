import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { after, before, test } from "node:test";
import {
  createSensitiveCrypto,
  createSensitiveReadCollector,
} from "../../template/packages/db/src/crypto/index.ts";
import { ENVELOPE_PREFIX } from "../../template/packages/db/src/crypto/envelope.ts";
import { testKeyProvider } from "../helpers/sinks-test.mjs";
import {
  InvalidSignatureError,
  MissingTimestampError,
  receiveWebhook,
  StaleWebhookError,
} from "../../template/packages/integrations/src/index.ts";
import { markInboundProcessed } from "../../template/packages/integrations/src/inbound/process.ts";
import {
  closeDbHelpers,
  createCarrierDb,
  psqlAs,
  resolveTestPassword,
} from "../helpers/db-test.mjs";
import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();
resolveTestPassword();

const SECRET = "webhook-test-secret";
const BODY = '{"hello":"world","email":"alice@example.com"}';

/** @type {import("../../template/packages/db/src/client.ts").Sql | null} */
let ingestSql = null;
/** @type {import("../../template/packages/db/src/client.ts").Sql | null} */
let workerSql = null;

function sign(body) {
  return `sha256=${createHmac("sha256", SECRET).update(body).digest("hex")}`;
}

before(async () => {
  ingestSql = await createCarrierDb("ingest");
  workerSql = await createCarrierDb("worker");
});

after(async () => {
  if (ingestSql) await ingestSql.end({ timeout: 5 });
  if (workerSql) await workerSql.end({ timeout: 5 });
  await closeDbHelpers();
});

function sensitive() {
  return createSensitiveCrypto(testKeyProvider(), {
    reads: createSensitiveReadCollector(),
  });
}

test("invalid signature is rejected", async () => {
  assert.ok(ingestSql);
  await assert.rejects(
    () =>
      receiveWebhook(ingestSql, sensitive(), {
        service: "probe",
        externalEventKey: "evt-bad-sig",
        rawBody: BODY,
        headers: { "x-signature": "sha256=deadbeef" },
        secret: SECRET,
        toleranceSec: 300,
        requiresTimestamp: true,
      }),
    (err) => err instanceof InvalidSignatureError,
  );
});

test("missing timestamp rejected when provider declares timestamp", async () => {
  assert.ok(ingestSql);
  await assert.rejects(
    () =>
      receiveWebhook(ingestSql, sensitive(), {
        service: "probe",
        externalEventKey: "evt-no-ts",
        rawBody: BODY,
        headers: { "x-signature": sign(BODY) },
        signatureHeader: sign(BODY),
        secret: SECRET,
        providerTimestamp: null,
        toleranceSec: 300,
        requiresTimestamp: true,
      }),
    (err) => err instanceof MissingTimestampError,
  );
});

test("missing timestamp allowed only when explicitly exempt", async () => {
  assert.ok(ingestSql);
  const key = "evt-exempt-ts";
  const result = await receiveWebhook(ingestSql, sensitive(), {
    service: "legacy-no-ts",
    externalEventKey: key,
    rawBody: BODY,
    headers: { "x-signature": sign(BODY) },
    signatureHeader: sign(BODY),
    secret: SECRET,
    providerTimestamp: null,
    toleranceSec: 300,
    requiresTimestamp: false,
  });
  assert.equal(result.status, "stored");
});

test("stale provider timestamp is rejected", async () => {
  assert.ok(ingestSql);
  const old = Math.floor(Date.now() / 1000) - 10_000;
  await assert.rejects(
    () =>
      receiveWebhook(ingestSql, sensitive(), {
        service: "probe",
        externalEventKey: "evt-stale",
        rawBody: BODY,
        headers: {
          "x-signature": sign(BODY),
          "x-timestamp": String(old),
        },
        signatureHeader: sign(BODY),
        secret: SECRET,
        providerTimestamp: old,
        toleranceSec: 60,
        requiresTimestamp: true,
      }),
    (err) => err instanceof StaleWebhookError,
  );
});

test("webhook received twice is stored once; duplicate has no fake id", async () => {
  assert.ok(ingestSql && workerSql);
  const key = "evt-dup-1";
  const now = Math.floor(Date.now() / 1000);
  const headers = {
    "x-signature": sign(BODY),
    "x-event-id": key,
    "x-timestamp": String(now),
    authorization: "Bearer leak",
    cookie: "a=b",
  };
  const first = await receiveWebhook(ingestSql, sensitive(), {
    service: "probe",
    externalEventKey: key,
    rawBody: BODY,
    headers,
    signatureHeader: sign(BODY),
    secret: SECRET,
    providerTimestamp: now,
    toleranceSec: 300,
    requiresTimestamp: true,
  });
  assert.equal(first.status, "stored");
  assert.ok("id" in first && first.id);

  const second = await receiveWebhook(ingestSql, sensitive(), {
    service: "probe",
    externalEventKey: key,
    rawBody: BODY,
    headers,
    signatureHeader: sign(BODY),
    secret: SECRET,
    providerTimestamp: now,
    toleranceSec: 300,
    requiresTimestamp: true,
  });
  assert.equal(second.status, "duplicate");
  assert.equal("id" in second, false);

  const count = await psqlAs(
    "worker",
    `SELECT count(*)::text FROM app.inbound_event
     WHERE service = 'probe' AND external_event_key = '${key}';`,
  );
  assert.equal(count.trim(), "1");

  const stored = await psqlAs(
    "worker",
    `SELECT raw_body::text, headers::text FROM app.inbound_event
     WHERE external_event_key = '${key}';`,
  );
  assert.match(stored, new RegExp(ENVELOPE_PREFIX));
  assert.doesNotMatch(stored, /alice@example.com/);
  assert.doesNotMatch(stored, /Bearer leak/i);
  assert.doesNotMatch(stored, /"cookie"/i);

  const once = await markInboundProcessed(workerSql, first.id);
  assert.equal(once.status, "processed");
  const twice = await markInboundProcessed(workerSql, first.id);
  assert.equal(twice.status, "already_processed");
});
