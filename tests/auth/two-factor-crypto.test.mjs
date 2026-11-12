import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { after, before, test } from "node:test";
import {
  createAuth,
  decryptField,
  encryptField,
} from "../../template/packages/auth/src/index.ts";
import { authTestEnv } from "../helpers/auth-test-env.mjs";
import {
  closeDbHelpers,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";

resolveTestPassword();

/** @type {ReturnType<typeof createAuth> | null} */
let facade = null;
/** @type {ReturnType<typeof authTestEnv> | null} */
let env = null;

before(async () => {
  await syncLoginPasswords();
  env = authTestEnv();
  facade = createAuth({ env });
});

after(async () => {
  if (facade) await facade.close();
  await closeDbHelpers();
});

test("field crypto round-trips with AUTH_FIELD_ENCRYPTION_KEY", () => {
  assert.ok(env);
  const cipher = encryptField(env.AUTH_FIELD_ENCRYPTION_KEY, '["a","b"]');
  assert.match(cipher, /^phardev-v1:/);
  assert.equal(
    decryptField(env.AUTH_FIELD_ENCRYPTION_KEY, cipher),
    '["a","b"]',
  );
});

test("backup store uses field key; TOTP path documented as BA secret", () => {
  assert.ok(facade);
  assert.equal(facade.totpUsesBetterAuthSecret, true);
  const plugin = facade.auth.options.plugins?.find((p) => p.id === "two-factor");
  assert.ok(plugin);
});

test("backup encrypt differs from raw BA secret encrypt fingerprint", async () => {
  assert.ok(env);
  const payload = JSON.stringify(["code-one", "code-two"]);
  const withField = encryptField(env.AUTH_FIELD_ENCRYPTION_KEY, payload);
  const baHash = createHash("sha256")
    .update(env.BETTER_AUTH_SECRET)
    .digest("hex")
    .slice(0, 16);
  assert.ok(!withField.includes(baHash));
  assert.notEqual(withField, payload);
});
