import { InvalidEncryptionKeysEnvError } from "./errors.ts";
import { parseMasterKeyBase64 } from "./master-key.ts";

const ENTRY_RE = /^([^:\s]+):(\S+)$/;

export const DEFAULT_LOCAL_KEY_ID = "local-v1";

/**
 * Parse `AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS`:
 * comma-separated `keyId:base64` entries. No default — empty/absent → {}.
 * Refuses: invalid format, duplicate keyId, overlap with currentKeyId.
 */
export function parsePreviousKeysEnv(
  raw: string | undefined,
  currentKeyId: string,
): Record<string, string> {
  if (raw === undefined || raw.trim() === "") return {};

  const out: Record<string, string> = {};
  for (const part of raw.split(",")) {
    const token = part.trim();
    if (!token) {
      throw new InvalidEncryptionKeysEnvError(
        "AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS: empty entry",
      );
    }
    const m = ENTRY_RE.exec(token);
    const keyId = m?.[1];
    const material = m?.[2];
    if (!keyId || !material) {
      throw new InvalidEncryptionKeysEnvError(
        "AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS: expected keyId:base64 entries",
      );
    }
    if (keyId === currentKeyId) {
      throw new InvalidEncryptionKeysEnvError(
        `AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS: current keyId "${currentKeyId}" must not appear in previous keys`,
      );
    }
    if (Object.hasOwn(out, keyId)) {
      throw new InvalidEncryptionKeysEnvError(
        `AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS: duplicate keyId "${keyId}"`,
      );
    }
    try {
      parseMasterKeyBase64(material);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "invalid key";
      throw new InvalidEncryptionKeysEnvError(
        `AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS[${keyId}]: ${msg}`,
      );
    }
    out[keyId] = material;
  }
  return out;
}

/** Resolve current key id from env — default only when env var absent. */
export function resolveCurrentKeyId(raw: string | undefined): string {
  const id = raw?.trim();
  if (!id) return DEFAULT_LOCAL_KEY_ID;
  if (!/^[\w.-]+$/.test(id)) {
    throw new InvalidEncryptionKeysEnvError(
      "AUTH_FIELD_ENCRYPTION_KEY_ID: invalid format",
    );
  }
  return id;
}
