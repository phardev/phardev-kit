import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import {
  AES_GCM_IV_LEN,
  AES_GCM_TAG_LEN,
  aesGcmOpen,
  aesGcmSeal,
} from "../../template/packages/db/src/crypto/aes-gcm.ts";

test("aesGcmSeal/Open round-trip", () => {
  const key = randomBytes(32);
  const blob = aesGcmSeal(key, Buffer.from("secret"));
  assert.equal(
    Buffer.from(aesGcmOpen(key, blob)).toString("utf8"),
    "secret",
  );
});

test("aesGcmOpen rejects truncated auth tag (12 bytes)", () => {
  const key = randomBytes(32);
  const blob = aesGcmSeal(key, Buffer.from("secret"));
  // Keep IV + only 12 bytes of the 16-byte tag (no ciphertext) → length check.
  const truncated = blob.subarray(0, AES_GCM_IV_LEN + 12);
  assert.equal(truncated.byteLength, AES_GCM_IV_LEN + 12);
  assert.throws(
    () => aesGcmOpen(key, truncated),
    (err) =>
      err instanceof Error &&
      err.message.includes(String(AES_GCM_TAG_LEN)) &&
      err.message.includes("12"),
  );
});

test("aesGcmOpen rejects wrong key", () => {
  const blob = aesGcmSeal(randomBytes(32), Buffer.from("secret"));
  assert.throws(() => aesGcmOpen(randomBytes(32), blob));
});
