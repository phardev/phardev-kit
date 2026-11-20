import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

const ALGO = "aes-256-gcm";
export const AES_GCM_IV_LEN = 12;
export const AES_GCM_TAG_LEN = 16;

/**
 * Seal bytes with AES-256-GCM. Layout: iv || tag || ciphertext.
 * Optional AAD binds the ciphertext (payload seal); omit for DEK wrap.
 */
export function aesGcmSeal(
  key: Uint8Array,
  plaintext: Uint8Array,
  aad?: Uint8Array,
): Uint8Array {
  const iv = randomBytes(AES_GCM_IV_LEN);
  const cipher = createCipheriv(ALGO, key, iv);
  if (aad) cipher.setAAD(Buffer.from(aad));
  const enc = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return new Uint8Array(Buffer.concat([iv, tag, enc]));
}

/** Open blob produced by aesGcmSeal; fails closed on auth/AAD mismatch. */
export function aesGcmOpen(
  key: Uint8Array,
  blob: Uint8Array,
  aad?: Uint8Array,
): Uint8Array {
  if (blob.byteLength < AES_GCM_IV_LEN) {
    throw new Error("AES-GCM blob too short");
  }
  const iv = blob.subarray(0, AES_GCM_IV_LEN);
  // Slice may be shorter than 16 if the blob was truncated — reject before setAuthTag.
  const tag = blob.subarray(AES_GCM_IV_LEN, AES_GCM_IV_LEN + AES_GCM_TAG_LEN);
  if (tag.byteLength !== AES_GCM_TAG_LEN) {
    throw new Error(
      `AES-GCM auth tag length must be ${AES_GCM_TAG_LEN}, got ${tag.byteLength}`,
    );
  }
  const data = blob.subarray(AES_GCM_IV_LEN + AES_GCM_TAG_LEN);
  if (data.byteLength < 1) {
    throw new Error("AES-GCM blob too short");
  }
  const decipher = createDecipheriv(ALGO, key, iv, {
    authTagLength: AES_GCM_TAG_LEN,
  });
  if (aad) decipher.setAAD(Buffer.from(aad));
  decipher.setAuthTag(tag);
  return new Uint8Array(
    Buffer.concat([decipher.update(data), decipher.final()]),
  );
}
