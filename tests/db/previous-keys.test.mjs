import assert from "node:assert/strict";
import { test } from "node:test";
import {
  InvalidEncryptionKeysEnvError,
  UnknownCryptoKeyIdError,
  createEnvelopeCrypto,
  createLocalKeyProvider,
  generateMasterKeyBase64,
  parseMasterKeyBase64,
  parsePreviousKeysEnv,
  resolveCurrentKeyId,
} from "../../template/packages/db/src/crypto/index.ts";

test("parsePreviousKeysEnv: absent/empty → {}", () => {
  assert.deepEqual(parsePreviousKeysEnv(undefined, "local-v2"), {});
  assert.deepEqual(parsePreviousKeysEnv("", "local-v2"), {});
  assert.deepEqual(parsePreviousKeysEnv("  ", "local-v2"), {});
});

test("parsePreviousKeysEnv: format invalide → échec", () => {
  assert.throws(
    () => parsePreviousKeysEnv("not-a-pair", "local-v2"),
    (err) =>
      err instanceof InvalidEncryptionKeysEnvError &&
      err.code === "CRYPTO_KEYS_ENV_INVALID",
  );
});

test("parsePreviousKeysEnv: keyId en double → échec", () => {
  const k = generateMasterKeyBase64();
  assert.throws(
    () => parsePreviousKeysEnv(`v1:${k},v1:${k}`, "local-v2"),
    /duplicate keyId/,
  );
});

test("parsePreviousKeysEnv: clé courante aussi dans previous → échec", () => {
  const k = generateMasterKeyBase64();
  assert.throws(
    () => parsePreviousKeysEnv(`local-v2:${k}`, "local-v2"),
    /must not appear in previous/,
  );
});

test("resolveCurrentKeyId defaults to local-v1", () => {
  assert.equal(resolveCurrentKeyId(undefined), "local-v1");
  assert.equal(resolveCurrentKeyId("local-v2"), "local-v2");
});

test("unknown keyId → CRYPTO_KEY_UNKNOWN (pas de repli)", async () => {
  const v1 = parseMasterKeyBase64(generateMasterKeyBase64());
  const provider = createLocalKeyProvider({
    keys: { v1 },
    currentKeyId: "v1",
  });
  const crypto = createEnvelopeCrypto(provider);
  const ref = {
    schema: "app",
    table: "patients",
    column: "nir",
    rowId: "row-1",
  };
  const cipher = await crypto.encrypt("secret", ref);
  const v2only = createLocalKeyProvider({
    keys: { v2: parseMasterKeyBase64(generateMasterKeyBase64()) },
    currentKeyId: "v2",
  });
  const cryptoV2 = createEnvelopeCrypto(v2only);
  await assert.rejects(
    () => cryptoV2.decrypt(cipher, ref),
    (err) =>
      err instanceof UnknownCryptoKeyIdError &&
      err.code === "CRYPTO_KEY_UNKNOWN",
  );
});

test("rotation: chiffré v1 → relu + rechiffré v2", async () => {
  const v1 = parseMasterKeyBase64(generateMasterKeyBase64());
  const v2 = parseMasterKeyBase64(generateMasterKeyBase64());
  const ref = {
    schema: "app",
    table: "patients",
    column: "nir",
    rowId: "row-rot",
  };
  const oldCrypto = createEnvelopeCrypto(
    createLocalKeyProvider({ keys: { v1 }, currentKeyId: "v1" }),
  );
  const cipherV1 = await oldCrypto.encrypt("iban-fr", ref);
  assert.match(cipherV1, /:v1:/);

  const rotated = createEnvelopeCrypto(
    createLocalKeyProvider({ keys: { v1, v2 }, currentKeyId: "v2" }),
  );
  assert.equal(await rotated.decrypt(cipherV1, ref), "iban-fr");
  const cipherV2 = await rotated.encrypt("iban-fr", ref);
  assert.match(cipherV2, /:v2:/);
  assert.equal(await rotated.decrypt(cipherV2, ref), "iban-fr");
});
