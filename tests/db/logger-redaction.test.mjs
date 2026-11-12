import assert from "node:assert/strict";
import { Writable } from "node:stream";
import { test } from "node:test";
import pino from "pino";
import {
  createLogger,
  listRegisteredTables,
  redactionPathsFromTables,
  resetRegisteredTablesForTests,
} from "../../template/packages/db/src/index.ts";

test("createLogger refuses empty classification registry", () => {
  resetRegisteredTablesForTests();
  assert.equal(listRegisteredTables().length, 0);
  assert.throws(
    () => createLogger({ skipEnsureRegistry: true }),
    /classification registry is empty/,
  );
});

test("createLogger loads classification registry automatically", async () => {
  resetRegisteredTablesForTests();
  assert.equal(listRegisteredTables().length, 0);

  const logger = createLogger();
  assert.ok(listRegisteredTables().length > 0);
  assert.equal(typeof logger.info, "function");

  const paths = redactionPathsFromTables(listRegisteredTables());
  assert.ok(paths.includes("email") || paths.includes("*.email"));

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
    ok: true,
  });
  await new Promise((r) => setImmediate(r));
  const out = chunks.join("");
  assert.match(out, /\[Redacted\]/);
  assert.doesNotMatch(out, /alice@example\.com/);
  assert.doesNotMatch(out, /2550812345678/);
});
