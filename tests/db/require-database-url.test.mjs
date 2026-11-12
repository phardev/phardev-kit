import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { createDb } from "../../template/packages/db/src/client.ts";
import { requireDatabaseUrl } from "../../template/packages/db/src/require-database-url.ts";
import { repoRoot } from "../../scripts/db-test-env.mjs";

test("requireDatabaseUrl throws when DATABASE_URL is missing or empty", () => {
  assert.throws(
    () => requireDatabaseUrl({}),
    /DATABASE_URL is required at startup/,
  );
  assert.throws(
    () => requireDatabaseUrl({ DATABASE_URL: "" }),
    /DATABASE_URL is required at startup|KIT-0012/,
  );
});

test("requireDatabaseUrl returns the env value when set", () => {
  assert.equal(
    requireDatabaseUrl({ DATABASE_URL: "postgres://local/test" }),
    "postgres://local/test",
  );
});

test("createDb validates URL at connect time (empty / missing → explicit error)", () => {
  assert.throws(() => createDb(""), /DATABASE_URL is required at startup/);
  const prev = process.env.DATABASE_URL;
  try {
    delete process.env.DATABASE_URL;
    assert.throws(() => createDb(), /DATABASE_URL is required at startup/);
  } finally {
    if (prev === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = prev;
  }
});

test("drizzle.config.ts has no DATABASE_URL default and resolves URL lazily", () => {
  const src = readFileSync(
    join(repoRoot, "template/packages/db/drizzle.config.ts"),
    "utf8",
  );
  assert.match(src, /requireDatabaseUrl/);
  assert.match(src, /get url\s*\(/);
  assert.doesNotMatch(src, /DATABASE_URL\s*\?\?/);
  assert.doesNotMatch(src, /url:\s*requireDatabaseUrl\s*\(\s*\)/);
});
