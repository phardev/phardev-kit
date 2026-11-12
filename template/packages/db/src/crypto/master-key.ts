import { randomBytes } from "node:crypto";

const MASTER_KEY_BYTES = 32;

/** Decode a base64 / base64url master key; must be exactly 32 bytes (no KDF). */
export function parseMasterKeyBase64(raw: string): Uint8Array {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("master key is empty");
  }
  const normalized = trimmed.replace(/-/g, "+").replace(/_/g, "/");
  const buf = Buffer.from(normalized, "base64");
  if (buf.byteLength !== MASTER_KEY_BYTES) {
    throw new Error(
      `master key must decode to ${MASTER_KEY_BYTES} bytes (got ${buf.byteLength})`,
    );
  }
  return new Uint8Array(buf);
}

/** Generate a new 32-byte master key as standard base64 (ops / tests). */
export function generateMasterKeyBase64(): string {
  return randomBytes(MASTER_KEY_BYTES).toString("base64");
}
