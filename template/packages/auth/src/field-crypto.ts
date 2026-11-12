import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const ALGO = "aes-256-gcm";
const IV_LEN = 12;
const TAG_LEN = 16;
const PREFIX = "phardev-v1:";

function keyBytes(secret: string): Buffer {
  return createHash("sha256").update(secret, "utf8").digest();
}

/** Encrypt UTF-8 plaintext with AUTH_FIELD_ENCRYPTION_KEY (AES-256-GCM). */
export function encryptField(secret: string, plaintext: string): string {
  const iv = randomBytes(IV_LEN);
  const cipher = createCipheriv(ALGO, keyBytes(secret), iv);
  const enc = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return PREFIX + Buffer.concat([iv, tag, enc]).toString("base64url");
}

/** Decrypt a value produced by encryptField. */
export function decryptField(secret: string, payload: string): string {
  if (!payload.startsWith(PREFIX)) {
    throw new Error("field crypto: unknown envelope");
  }
  const raw = Buffer.from(payload.slice(PREFIX.length), "base64url");
  const iv = raw.subarray(0, IV_LEN);
  const tag = raw.subarray(IV_LEN, IV_LEN + TAG_LEN);
  const data = raw.subarray(IV_LEN + TAG_LEN);
  const decipher = createDecipheriv(ALGO, keyBytes(secret), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString(
    "utf8",
  );
}

/** Backup-code storage pair for Better Auth twoFactor plugin. */
export function backupCodeStore(fieldKey: string) {
  return {
    encrypt: async (token: string) => encryptField(fieldKey, token),
    decrypt: async (token: string) => decryptField(fieldKey, token),
  };
}
