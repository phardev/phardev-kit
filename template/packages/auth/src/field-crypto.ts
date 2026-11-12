import {
  createEnvelopeCrypto,
  createLocalKeyProvider,
  parseMasterKeyBase64,
  type KeyProvider,
  type SensitiveFieldRef,
} from "@repo/db";
import { requireBackupUserId, runWithBackupUserId } from "./backup-user-context.ts";

export const DEFAULT_LOCAL_KEY_ID = "local-v1";

export function backupCodesRef(userId: string): SensitiveFieldRef {
  return {
    schema: "auth",
    table: "two_factor",
    column: "backup_codes",
    rowId: userId,
  };
}

/** Build LocalKeyProvider from AUTH_FIELD_ENCRYPTION_KEY (32-byte base64). */
export function localKeyProviderFromMasterKey(
  masterKeyBase64: string,
  currentKeyId = DEFAULT_LOCAL_KEY_ID,
  previousKeys: Readonly<Record<string, string>> = {},
): KeyProvider {
  const keys: Record<string, Uint8Array> = {
    [currentKeyId]: parseMasterKeyBase64(masterKeyBase64),
  };
  for (const [id, raw] of Object.entries(previousKeys)) {
    keys[id] = parseMasterKeyBase64(raw);
  }
  return createLocalKeyProvider({ keys, currentKeyId });
}

/** Encrypt backup-codes payload; AAD bound to userId. */
export async function encryptBackupCodes(
  masterKeyBase64: string,
  plaintext: string,
  userId: string,
): Promise<string> {
  const crypto = createEnvelopeCrypto(
    localKeyProviderFromMasterKey(masterKeyBase64),
  );
  return crypto.encrypt(plaintext, backupCodesRef(userId));
}

/** Decrypt backup-codes; fails if sealed for a different userId. */
export async function decryptBackupCodes(
  masterKeyBase64: string,
  ciphertext: string,
  userId: string,
): Promise<string> {
  const crypto = createEnvelopeCrypto(
    localKeyProviderFromMasterKey(masterKeyBase64),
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
