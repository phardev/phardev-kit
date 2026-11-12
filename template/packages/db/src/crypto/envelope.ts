import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

const ALGO = "aes-256-gcm";
const IV_LEN = 12;
const TAG_LEN = 16;
export const ENVELOPE_PREFIX = "phardev-env-v1:";

export type ParsedEnvelope = {
  keyId: string;
  wrappedDek: Uint8Array;
  /** iv || tag || ciphertext */
  payload: Uint8Array;
};

/** Seal plaintext with DEK + AAD (schema.table.column:rowId). */
export function sealWithDek(
  dek: Uint8Array,
  plaintext: string,
  aad: string,
): Uint8Array {
  const iv = randomBytes(IV_LEN);
  const cipher = createCipheriv(ALGO, dek, iv);
  cipher.setAAD(Buffer.from(aad, "utf8"));
  const enc = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return new Uint8Array(Buffer.concat([iv, tag, enc]));
}

/** Open payload sealed by sealWithDek; fails if AAD mismatches. */
export function openWithDek(
  dek: Uint8Array,
  payload: Uint8Array,
  aad: string,
): string {
  if (payload.byteLength < IV_LEN + TAG_LEN + 1) {
    throw new Error("ciphertext payload too short");
  }
  const iv = payload.subarray(0, IV_LEN);
  const tag = payload.subarray(IV_LEN, IV_LEN + TAG_LEN);
  const data = payload.subarray(IV_LEN + TAG_LEN);
  const decipher = createDecipheriv(ALGO, dek, iv);
  decipher.setAAD(Buffer.from(aad, "utf8"));
  decipher.setAuthTag(tag);
  return Buffer.concat([
    decipher.update(data),
    decipher.final(),
  ]).toString("utf8");
}

export function formatEnvelope(parts: ParsedEnvelope): string {
  const keyId = encodeURIComponent(parts.keyId);
  const wrapped = Buffer.from(parts.wrappedDek).toString("base64url");
  const payload = Buffer.from(parts.payload).toString("base64url");
  return `${ENVELOPE_PREFIX}${keyId}:${wrapped}:${payload}`;
}

export function parseEnvelope(blob: string): ParsedEnvelope {
  if (!blob.startsWith(ENVELOPE_PREFIX)) {
    throw new Error("unknown envelope prefix");
  }
  const rest = blob.slice(ENVELOPE_PREFIX.length);
  const first = rest.indexOf(":");
  const second = rest.indexOf(":", first + 1);
  if (first < 0 || second < 0) {
    throw new Error("malformed envelope");
  }
  const keyId = decodeURIComponent(rest.slice(0, first));
  const wrappedDek = new Uint8Array(
    Buffer.from(rest.slice(first + 1, second), "base64url"),
  );
  const payload = new Uint8Array(
    Buffer.from(rest.slice(second + 1), "base64url"),
  );
  return { keyId, wrappedDek, payload };
}
