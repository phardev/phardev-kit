import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { after, before, test } from "node:test";
import {
  backupCodesRef,
  decryptBackupCodes,
  encryptBackupCodes,
} from "../../template/packages/auth/src/index.ts";
import { ENVELOPE_PREFIX } from "../../template/packages/db/src/crypto/envelope.ts";
import { authTestEnv, createTestAuth } from "../helpers/auth-test-env.mjs";
import {
  closeDbHelpers,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

resolveTestPassword();

const USER_A = "00000000-0000-7000-8000-00000000d001";
const USER_B = "00000000-0000-7000-8000-00000000d002";

/** @type {ReturnType<typeof createTestAuth> | null} */
let facade = null;
/** @type {ReturnType<typeof authTestEnv> | null} */
let env = null;

before(async () => {
  await syncLoginPasswords();
  env = authTestEnv();
  facade = createTestAuth({ env });
});

after(async () => {
  if (facade) await facade.close();
  await closeDbHelpers();
});

test("backup codes round-trip via KeyProvider envelope bound to userId", async () => {
  assert.ok(env);
  const cipher = await encryptBackupCodes(
    env.AUTH_FIELD_ENCRYPTION_KEY,
    '["a","b"]',
    USER_A,
  );
  assert.ok(cipher.startsWith(ENVELOPE_PREFIX));
  assert.equal(
    await decryptBackupCodes(env.AUTH_FIELD_ENCRYPTION_KEY, cipher, USER_A),
    '["a","b"]',
  );
});

test("backup codes AAD: copy to another user fails decrypt", async () => {
  assert.ok(env);
  const cipher = await encryptBackupCodes(
    env.AUTH_FIELD_ENCRYPTION_KEY,
    '["code"]',
    USER_A,
  );
  await assert.rejects(
    () => decryptBackupCodes(env.AUTH_FIELD_ENCRYPTION_KEY, cipher, USER_B),
    /auth|Unsupported|unable|bad|decrypt|Cipher/i,
  );
  assert.equal(backupCodesRef(USER_A).rowId, USER_A);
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
    USER_A,
  );
  const baHash = createHash("sha256")
    .update(env.BETTER_AUTH_SECRET)
    .digest("hex")
    .slice(0, 16);
  assert.ok(!withField.includes(baHash));
  assert.notEqual(withField, payload);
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
