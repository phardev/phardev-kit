/**
 * #121 / 035 — guard against regressing the generated-project lockout test
 * back to `{ client: sql }` (breaks AuthDb / typecheck on day 1).
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const lockoutTest = join(
  root,
  "template/packages/auth/src/login-lockout.integration.test.ts",
);

test("login-lockout.integration.test uses createAuthDb (not { client: sql }) (#035)", () => {
  const src = readFileSync(lockoutTest, "utf8");
  assert.match(
    src,
    /createAuthDb/,
    "generated lockout test must call createAuthDb",
  );
  assert.match(
    src,
    /from ["'].*create-auth-db/,
    "generated lockout test must import createAuthDb from create-auth-db",
  );
  assert.doesNotMatch(
    src,
    /\{\s*client\s*:\s*sql\s*\}/,
    "must not pass { client: sql } — use createAuthDb(url) instead",
  );
});
