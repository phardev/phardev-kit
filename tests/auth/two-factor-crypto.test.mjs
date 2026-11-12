import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { after, before, test } from "node:test";
import {
  BACKUP_CODES_REF,
  createAuth,
  decryptBackupCodes,
  encryptBackupCodes,
} from "../../template/packages/auth/src/index.ts";
import { ENVELOPE_PREFIX } from "../../template/packages/db/src/crypto/envelope.ts";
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

test("backup codes round-trip via KeyProvider envelope", async () => {
  assert.ok(env);
  const cipher = await encryptBackupCodes(
    env.AUTH_FIELD_ENCRYPTION_KEY,
    '["a","b"]',
  );
  assert.ok(cipher.startsWith(ENVELOPE_PREFIX));
  assert.equal(
    await decryptBackupCodes(env.AUTH_FIELD_ENCRYPTION_KEY, cipher),
    '["a","b"]',
  );
});

test("backup store uses KeyProvider; TOTP path remains BA secret", () => {
  assert.ok(facade);
  assert.equal(facade.totpUsesBetterAuthSecret, true);
  assert.ok(facade.keyProvider);
  const plugin = facade.auth.options.plugins?.find((p) => p.id === "two-factor");
  assert.ok(plugin);
});

test("backup encrypt differs from raw BA secret fingerprint", async () => {
  assert.ok(env);
  const payload = JSON.stringify(["code-one", "code-two"]);
  const withField = await encryptBackupCodes(
    env.AUTH_FIELD_ENCRYPTION_KEY,
    payload,
  );
  const baHash = createHash("sha256")
    .update(env.BETTER_AUTH_SECRET)
    .digest("hex")
    .slice(0, 16);
  assert.ok(!withField.includes(baHash));
  assert.notEqual(withField, payload);
  assert.equal(BACKUP_CODES_REF.column, "backup_codes");
});

test("loadAuthEnv rejects non-32-byte AUTH_FIELD_ENCRYPTION_KEY", async () => {
  assert.ok(env);
  const { loadAuthEnv } = await import(
    "../../template/packages/auth/src/env.ts"
  );
  assert.throws(
    () =>
      loadAuthEnv({
        ...env,
        AUTH_FIELD_ENCRYPTION_KEY: Buffer.from("too-short").toString("base64"),
      }),
    /AUTH_FIELD_ENCRYPTION_KEY|32 bytes/,
  );
});
