import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createAwsKmsKeyProvider,
  createEnvelopeCrypto,
  createLocalKeyProvider,
  createSensitiveCrypto,
  createSensitiveReadCollector,
  generateMasterKeyBase64,
  parseMasterKeyBase64,
} from "../../template/packages/db/src/crypto/index.ts";

const refA = {
  schema: "app",
  table: "patients",
  column: "nir",
  rowId: "row-1",
};
const refB = {
  schema: "app",
  table: "patients",
  column: "nir",
  rowId: "row-2",
};

function localProvider(currentKeyId = "v1", extra = {}) {
  const keys = { v1: parseMasterKeyBase64(generateMasterKeyBase64()), ...extra };
  return createLocalKeyProvider({ keys, currentKeyId });
}

function withReads(provider, cache) {
  return createSensitiveCrypto(provider, {
    reads: createSensitiveReadCollector(),
    ...(cache ? { cache } : {}),
  });
}

test("parseMasterKeyBase64 rejects wrong length (no passphrase KDF)", () => {
  assert.throws(() => parseMasterKeyBase64("cGFzc3BocmFzZQ=="), /32 bytes/);
  const ok = generateMasterKeyBase64();
  assert.equal(parseMasterKeyBase64(ok).byteLength, 32);
});

test("LocalKeyProvider round-trip encrypt/decrypt sensitive column", async () => {
  const crypto = withReads(localProvider());
  const cipher = await crypto.encrypt("2550812345678", refA);
  assert.match(cipher, /^phardev-env-v1:/);
  assert.equal(await crypto.decrypt(cipher, refA), "2550812345678");
});

test("AAD: ciphertext copied to another row fails decrypt", async () => {
  const crypto = withReads(localProvider());
  const cipher = await crypto.encrypt("secret-nir", refA);
  await assert.rejects(
    () => crypto.decrypt(cipher, refB),
    /auth|Unsupported|unable|bad|decrypt|Cipher/i,
  );
});

test("master-key rotation: decrypt with previous keyId still works", async () => {
  const v1 = parseMasterKeyBase64(generateMasterKeyBase64());
  const v2 = parseMasterKeyBase64(generateMasterKeyBase64());
  const cryptoV1 = withReads(
    createLocalKeyProvider({ keys: { v1 }, currentKeyId: "v1" }),
  );
  const cipher = await cryptoV1.encrypt("iban-fr", refA);
  const cryptoRotated = withReads(
    createLocalKeyProvider({
      keys: { v1, v2 },
      currentKeyId: "v2",
    }),
  );
  assert.equal(await cryptoRotated.decrypt(cipher, refA), "iban-fr");
  const fresh = await cryptoRotated.encrypt("iban-fr-2", refA);
  assert.match(fresh, /^phardev-env-v1:v2:/);
});

test("AwsKmsKeyProvider with fake client + DEK cache bounds wrap calls", async () => {
  let encryptCalls = 0;
  let decryptCalls = 0;
  const fake = {
    async encrypt({ Plaintext }) {
      encryptCalls += 1;
      return {
        CiphertextBlob: new Uint8Array(Plaintext),
        KeyId: "kms-alias/test",
      };
    },
    async decrypt({ CiphertextBlob }) {
      decryptCalls += 1;
      return { Plaintext: CiphertextBlob, KeyId: "kms-alias/test" };
    },
  };
  const provider = createAwsKmsKeyProvider({
    client: fake,
    keyId: "kms-alias/test",
  });
  const crypto = withReads(provider, { maxAgeMs: 60_000, maxUses: 500 });
  for (let i = 0; i < 1000; i += 1) {
    const c = await crypto.encrypt(`val-${i}`, {
      ...refA,
      rowId: `row-${i % 10}`,
    });
    await crypto.decrypt(c, { ...refA, rowId: `row-${i % 10}` });
  }
  assert.ok(
    encryptCalls <= 5,
    `wrap calls should be bounded by DEK cache, got ${encryptCalls}`,
  );
  assert.ok(
    decryptCalls <= 20,
    `unwrap calls should be bounded by unwrap cache, got ${decryptCalls}`,
  );
});

test("createSensitiveCrypto without reads throws at startup", () => {
  assert.throws(
    () => createSensitiveCrypto(localProvider(), /** @type {any} */ ({})),
    /reads collector is required/,
  );
});

test("sensitive read collector aggregates columns + distinct rows", async () => {
  const reads = createSensitiveReadCollector();
  const crypto = createSensitiveCrypto(localProvider(), { reads });
  const c1 = await crypto.encrypt("a", refA);
  const c2 = await crypto.encrypt("b", refB);
  await crypto.decrypt(c1, refA);
  await crypto.decrypt(c2, refB);
  await crypto.decrypt(c1, refA);
  const summary = crypto.drainSensitiveReads();
  assert.equal(summary.rowCount, 2);
  assert.equal(summary.columns.length, 1);
  assert.equal(summary.columns[0].column, "nir");
});

test("envelope crypto (auth path) does not require read collector", async () => {
  const crypto = createEnvelopeCrypto(localProvider());
  const c = await crypto.encrypt("x", refA);
  assert.equal(await crypto.decrypt(c, refA), "x");
});
