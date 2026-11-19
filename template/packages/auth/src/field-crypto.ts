import {
  createEnvelopeCrypto,
  localKeyProviderFromEnv,
  type KeyProvider,
  type SensitiveFieldRef,
} from "@repo/db";
import { requireBackupUserId, runWithBackupUserId } from "./backup-user-context.ts";

export { DEFAULT_LOCAL_KEY_ID } from "@repo/db";

export function backupCodesRef(userId: string): SensitiveFieldRef {
  return {
    schema: "auth",
    table: "two_factor",
    column: "backup_codes",
    rowId: userId,
  };
}

/**
 * Build LocalKeyProvider from AUTH_FIELD_ENCRYPTION_KEY (+ optional previous).
 * Prefer loadAuthEnv / keyProviderFromAuthEnv at startup.
 */
export function localKeyProviderFromMasterKey(
  masterKeyBase64: string,
  currentKeyId?: string,
  previousKeys: Readonly<Record<string, string>> = {},
): KeyProvider {
  const previousRaw = Object.entries(previousKeys)
    .map(([id, raw]) => `${id}:${raw}`)
    .join(",");
  return localKeyProviderFromEnv({
    currentKeyBase64: masterKeyBase64,
    currentKeyIdRaw: currentKeyId,
    previousKeysRaw: previousRaw || undefined,
  });
}

/** Encrypt backup-codes payload; AAD bound to userId. */
export async function encryptBackupCodes(
  masterKeyBase64: string,
  plaintext: string,
  userId: string,
  previousKeys?: Readonly<Record<string, string>>,
): Promise<string> {
  const crypto = createEnvelopeCrypto(
    localKeyProviderFromMasterKey(masterKeyBase64, undefined, previousKeys),
  );
  return crypto.encrypt(plaintext, backupCodesRef(userId));
}

/** Decrypt backup-codes; fails if sealed for a different userId. */
export async function decryptBackupCodes(
  masterKeyBase64: string,
  ciphertext: string,
  userId: string,
  previousKeys?: Readonly<Record<string, string>>,
): Promise<string> {
  const crypto = createEnvelopeCrypto(
    localKeyProviderFromMasterKey(masterKeyBase64, undefined, previousKeys),
  );
  return crypto.decrypt(ciphertext, backupCodesRef(userId));
}

/** Backup-code storage for Better Auth — AAD bound to current user id. */
export function backupCodeStore(provider: KeyProvider) {
  const crypto = createEnvelopeCrypto(provider);
  return {
    encrypt: async (token: string) => {
      const userId = await requireBackupUserId();
      return crypto.encrypt(token, backupCodesRef(userId));
    },
    decrypt: async (token: string) => {
      const userId = await requireBackupUserId();
      return crypto.decrypt(token, backupCodesRef(userId));
    },
  };
}

export { runWithBackupUserId };
