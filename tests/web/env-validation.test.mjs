import assert from "node:assert/strict";
import { test } from "node:test";
import { loadWebEnv } from "../../template/apps/web/src/env.ts";
import { comfortRedirectsEnabled } from "../../template/apps/web/src/env.ts";
import { randomBytes } from "node:crypto";

function validEnv() {
  return {
    BETTER_AUTH_SECRET: randomBytes(32).toString("base64url"),
    BETTER_AUTH_URL: "https://auth.test.local",
    BETTER_AUTH_TRUSTED_ORIGINS: "https://app.test.local",
    AUTH_DATABASE_URL: "postgres://auth@127.0.0.1:54329/db",
    AUTH_FIELD_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
    DATABASE_URL: "postgres://app@127.0.0.1:54329/db",
    WEB_APP_URL: "https://app.test.local",
  };
}

test("loadWebEnv rejects missing secrets (no defaults)", () => {
  assert.throws(() => loadWebEnv({}), /invalid or missing/);
  assert.throws(
    () => loadWebEnv({ ...validEnv(), DATABASE_URL: undefined }),
    /DATABASE_URL|web env/,
  );
});

test("loadWebEnv accepts complete env and uses WEB_APP_URL as BA baseURL", () => {
  const env = loadWebEnv({
    ...validEnv(),
    BETTER_AUTH_URL: "https://ignored.example",
  });
  assert.equal(env.WEB_APP_URL, "https://app.test.local");
  assert.equal(env.BETTER_AUTH_URL, "https://app.test.local");
  assert.ok(env.BETTER_AUTH_SECRET.length >= 32);
});

test("comfort redirects default on; WEB_COMFORT_REDIRECTS=0 disables", () => {
  // Comfort setting (not a secret) — default ON when unset (KIT-0012 = secrets).
  assert.equal(comfortRedirectsEnabled({}), true);
  assert.equal(comfortRedirectsEnabled({ WEB_COMFORT_REDIRECTS: "0" }), false);
});
