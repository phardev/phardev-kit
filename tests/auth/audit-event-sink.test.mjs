import assert from "node:assert/strict";
import { after, test } from "node:test";
import {
  createAuditAuthEventSink,
  subjectFingerprint,
} from "../../template/packages/auth/src/index.ts";
import {
  createAuditWriter,
  createDb,
  generateMasterKeyBase64,
} from "../../template/packages/db/src/index.ts";
import {
  closeDbHelpers,
  connectionUrl,
  LOGIN,
  psqlAs,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

resolveTestPassword();

after(async () => {
  await closeDbHelpers();
});

test("AuthEventSink stores userId or HMAC fingerprint — never email", async () => {
  await syncLoginPasswords();
  const db = createDb(connectionUrl(LOGIN.app));
  const hmacKey = generateMasterKeyBase64();
  const audit = createAuditWriter(db);
  const sink = createAuditAuthEventSink({ audit, subjectHmacKey: hmacKey });

  await psqlAs("migrator", `TRUNCATE audit.audit_log;`);
  await sink.emit({ type: "login_success", userId: "00000000-0000-7000-8000-00000000c001" });
  await sink.emit({
    type: "login_failure",
    email: "victim@example.com",
  });

  const rows = await psqlAs(
    "lecture",
    `SELECT action, actor_user_id::text, meta::text FROM audit.audit_log ORDER BY occurred_at`,
  );
  assert.match(rows, /auth\.login_success/);
  assert.match(rows, /auth\.login_failure/);
  assert.match(rows, /00000000-0000-7000-8000-00000000c001/);
  assert.doesNotMatch(rows, /victim@example\.com|example\.com/);
  const fp = subjectFingerprint(hmacKey, "victim@example.com");
  assert.match(rows, new RegExp(fp.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));

  await db.end({ timeout: 5 });
});
