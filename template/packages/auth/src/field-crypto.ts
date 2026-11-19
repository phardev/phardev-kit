import {
  createEnvelopeCrypto,
  keyProviderFromEnvSource,
  type EncryptionKeysEnv,
  type KeyProvider,
  type SensitiveFieldRef,
} from "@repo/db";
import { requireBackupUserId, runWithBackupUserId } from "./backup-user-context.ts";

export { DEFAULT_LOCAL_KEY_ID } from "@repo/db";

type EncryptionEnvSource =
  | EncryptionKeysEnv
  | NodeJS.ProcessEnv
  | Record<string, string | undefined>;

export function backupCodesRef(userId: string): SensitiveFieldRef {
  return {
    schema: "auth",
    table: "two_factor",
    column: "backup_codes",
    rowId: userId,
  };
}

/** Encrypt backup-codes payload; AAD bound to userId. Env must pass the shared key loader. */
export async function encryptBackupCodes(
  envSource: EncryptionEnvSource,
  plaintext: string,
  userId: string,
): Promise<string> {
  // Always via shared loader — never accept a raw unvalidated master key.
  const crypto = createEnvelopeCrypto(keyProviderFromEnvSource(envSource));
  return crypto.encrypt(plaintext, backupCodesRef(userId));
}

/** Decrypt backup-codes; fails if sealed for a different userId. */
export async function decryptBackupCodes(
  envSource: EncryptionEnvSource,
  ciphertext: string,
  userId: string,
): Promise<string> {
  const crypto = createEnvelopeCrypto(keyProviderFromEnvSource(envSource));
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
