import assert from "node:assert/strict";
import { test } from "node:test";
import {
  authEventResult,
  createAuditAuthEventSink,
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

test("authEventResult maps failures to denied", () => {
  assert.equal(authEventResult("login_failure"), "denied");
  assert.equal(authEventResult("login_lockout"), "denied");
  assert.equal(authEventResult("two_factor_failure"), "denied");
  assert.equal(authEventResult("password_reset_refused"), "denied");
  assert.equal(authEventResult("login_success"), "allowed");
  assert.equal(authEventResult("two_factor_success"), "allowed");
  assert.equal(authEventResult("password_reset_requested"), "allowed");
  assert.equal(authEventResult("role_changed"), "allowed");
  assert.equal(authEventResult("session_role_unresolved"), "denied");
});

test("AuthEventSink persists denied for failure events", async () => {
  await syncLoginPasswords();
  const db = createDb(connectionUrl(LOGIN.app));
  const sink = createAuditAuthEventSink({
    audit: createAuditWriter(db),
    subjectHmacKey: generateMasterKeyBase64(),
  });
  await psqlAs("migrator", `TRUNCATE audit.audit_log;`);

  await sink.emit({ type: "login_failure", email: "x@y.z" });
  await sink.emit({ type: "login_lockout", email: "x@y.z" });
  await sink.emit({
    type: "two_factor_failure",
    userId: "00000000-0000-7000-8000-00000000e001",
  });
  await sink.emit({
    type: "login_success",
    userId: "00000000-0000-7000-8000-00000000e001",
  });

  const rows = await psqlAs(
    "lecture",
    `SELECT action, result FROM audit.audit_log ORDER BY occurred_at`,
  );
  assert.match(rows, /auth\.login_failure\|denied/);
  assert.match(rows, /auth\.login_lockout\|denied/);
  assert.match(rows, /auth\.two_factor_failure\|denied/);
  assert.match(rows, /auth\.login_success\|allowed/);
  assert.doesNotMatch(rows, /x@y\.z/);

  await db.end({ timeout: 5 });
  await closeDbHelpers();
});
