import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { loadApiEnv } from "../../template/apps/api/src/env.ts";

function validEnv() {
  return {
    DATABASE_URL: "postgres://app@127.0.0.1:54329/db",
    AUTH_DATABASE_URL: "postgres://auth@127.0.0.1:54329/db",
    BETTER_AUTH_SECRET: randomBytes(32).toString("base64url"),
    BETTER_AUTH_URL: "https://api.test.local",
    AUTH_FIELD_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
    CORS_ORIGINS: "https://app.test.local,https://admin.test.local",
  };
}

test("loadApiEnv requires CORS_ORIGINS with no default list", () => {
  assert.throws(() => loadApiEnv({}), /CORS_ORIGINS|api env/);
  assert.throws(
    () => loadApiEnv({ ...validEnv(), CORS_ORIGINS: undefined }),
    /CORS_ORIGINS|api env/,
  );
  assert.throws(
    () => loadApiEnv({ ...validEnv(), CORS_ORIGINS: "  ,  " }),
    /CORS_ORIGINS/,
  );
});

test("loadApiEnv parses comma-separated origins", () => {
  const env = loadApiEnv(validEnv());
  assert.deepEqual(env.corsOrigins, [
    "https://app.test.local",
    "https://admin.test.local",
  ]);
});
