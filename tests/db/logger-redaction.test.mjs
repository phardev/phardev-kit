import assert from "node:assert/strict";
import { Writable } from "node:stream";
import { test } from "node:test";
import pino from "pino";
import {
  createLogger,
  getClassification,
  listRegisteredTables,
  redactionPathsFromTables,
  resetRegisteredTablesForTests,
  rgpdPersonalColumnsFromTables,
} from "../../template/packages/db/src/index.ts";
import { session } from "../../template/packages/db/src/schemas/auth-session.ts";

test("createLogger refuses empty classification registry", () => {
  resetRegisteredTablesForTests();
  assert.equal(listRegisteredTables().length, 0);
  assert.throws(
    () => createLogger({ skipEnsureRegistry: true }),
    /classification registry is empty/,
  );
});

test("session ip_address and user_agent are personnel (#84 / 006)", () => {
  assert.equal(getClassification(session.ipAddress), "personnel");
  assert.equal(getClassification(session.userAgent), "personnel");
});

test("session ip_address and user_agent are in RGPD export and erasure set (#84)", () => {
  const cols = rgpdPersonalColumnsFromTables([session]);
  const keys = new Set(
    cols.map((c) => `${c.schema}.${c.table}.${c.column}:${c.dataClass}`),
  );
  assert.ok(keys.has("auth.session.ip_address:personnel"));
  assert.ok(keys.has("auth.session.user_agent:personnel"));
});

test("createLogger loads classification registry automatically", async () => {
  resetRegisteredTablesForTests();
  assert.equal(listRegisteredTables().length, 0);

  const logger = createLogger();
  assert.ok(listRegisteredTables().length > 0);
  assert.equal(typeof logger.info, "function");

  const paths = redactionPathsFromTables(listRegisteredTables());
  assert.ok(paths.includes("email") || paths.includes("*.email"));
  assert.ok(
    paths.includes("ip_address") || paths.includes("*.ip_address"),
    "ip_address must be redacted (personnel)",
  );
  assert.ok(
    paths.includes("user_agent") || paths.includes("*.user_agent"),
    "user_agent must be redacted (personnel)",
  );

  /** @type {string[]} */
  const chunks = [];
  const stream = new Writable({
    write(chunk, _enc, cb) {
      chunks.push(String(chunk));
      cb();
    },
  });
  const streamed = pino(
    { level: "info", redact: { paths, censor: "[Redacted]" } },
    stream,
  );
  streamed.info({
    email: "alice@example.com",
    nir: "2550812345678",
    ip_address: "203.0.113.10",
    user_agent: "Mozilla/5.0 SecretUA",
    ok: true,
  });
  await new Promise((r) => setImmediate(r));
  const out = chunks.join("");
  assert.match(out, /\[Redacted\]/);
  assert.doesNotMatch(out, /alice@example\.com/);
  assert.doesNotMatch(out, /2550812345678/);
  assert.doesNotMatch(out, /203\.0\.113\.10/);
  assert.doesNotMatch(out, /SecretUA/);
});
