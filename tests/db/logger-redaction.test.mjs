import assert from "node:assert/strict";
import { Writable } from "node:stream";
import { test } from "node:test";
import { text } from "drizzle-orm/pg-core";
import pino from "pino";
import { classify } from "../../template/packages/db/src/classification.ts";
import { pkUuidV7 } from "../../template/packages/db/src/columns.ts";
import { defineTable } from "../../template/packages/db/src/define-table.ts";
import { createLogger } from "../../template/packages/db/src/logger/create-logger.ts";
import { redactionPathsFromTables } from "../../template/packages/db/src/logger/redaction-paths.ts";

test("logger redacts email and NIR from classification", async () => {
  const patients = defineTable("patients_log", {
    id: pkUuidV7(),
    email: classify.personnel(text("email").notNull()),
    nir: classify.sensible(text("nir").notNull()),
  });

  const paths = redactionPathsFromTables([patients]);
  assert.ok(paths.includes("email"));
  assert.ok(paths.includes("nir"));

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
  assert.match(out, /"ok":true/);

  const logger = createLogger({ tables: [patients] });
  assert.equal(typeof logger.info, "function");
});
