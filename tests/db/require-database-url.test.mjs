import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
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

test("drizzle.config.ts has no DATABASE_URL default and uses requireDatabaseUrl", () => {
  const src = readFileSync(
    join(repoRoot, "template/packages/db/drizzle.config.ts"),
    "utf8",
  );
  assert.match(src, /requireDatabaseUrl/);
  assert.doesNotMatch(src, /DATABASE_URL\s*\?\?/);
  assert.doesNotMatch(src, /process\.env\[["']DATABASE_URL["']\]\s*\?\?/);
});
