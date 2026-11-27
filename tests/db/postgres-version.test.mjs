import assert from "node:assert/strict";
import { test } from "node:test";
import {
  PostgresVersionError,
  assertPostgres17OrThrow,
  formatPostgresVersionRequiredMessage,
  MIN_POSTGRES_VERSION_NUM,
} from "../../template/.kit/scripts/db-test/postgres-version.mjs";

test("format message includes detected version", () => {
  assert.equal(
    formatPostgresVersionRequiredMessage(160_004, "16.4"),
    "PostgreSQL 17 ou plus est requis (version détectée : 16.4)",
  );
  assert.equal(
    formatPostgresVersionRequiredMessage(150_000, ""),
    "PostgreSQL 17 ou plus est requis (version détectée : 150000)",
  );
});

test("assertPostgres17OrThrow rejects PG < 17 with kit message", async () => {
  const sql = async () => [{ n: 160_004, v: "16.4" }];
  sql.unsafe = sql;
  // Tagged template shim for postgres.js style
  const fakeSql = Object.assign(
    (strings, ..._values) => {
      void strings;
      return Promise.resolve([{ n: 160_004, v: "16.4" }]);
    },
    {},
  );

  await assert.rejects(
    () => assertPostgres17OrThrow(/** @type {any} */ (fakeSql)),
    (err) => {
      assert.ok(err instanceof PostgresVersionError);
      assert.equal(err.code, "POSTGRES_VERSION_REQUIRED");
      assert.equal(
        err.message,
        "PostgreSQL 17 ou plus est requis (version détectée : 16.4)",
      );
      return true;
    },
  );
});

test("assertPostgres17OrThrow accepts PG 17+", async () => {
  const fakeSql = (strings, ..._values) => {
    void strings;
    return Promise.resolve([
      { n: MIN_POSTGRES_VERSION_NUM, v: "17.7" },
    ]);
  };
  await assertPostgres17OrThrow(/** @type {any} */ (fakeSql));
});
