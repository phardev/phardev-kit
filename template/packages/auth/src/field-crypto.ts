import {
  createLocalKeyProvider,
  createSensitiveCrypto,
  parseMasterKeyBase64,
  type KeyProvider,
  type SensitiveCrypto,
  type SensitiveFieldRef,
} from "@repo/db";

/** Fixed AAD binding for Better Auth backup-code store (no row id in BA API). */
export const BACKUP_CODES_REF: SensitiveFieldRef = {
  schema: "auth",
  table: "two_factor",
  column: "backup_codes",
  rowId: "store",
};

export const DEFAULT_LOCAL_KEY_ID = "local-v1";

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

export function sensitiveCryptoFromMasterKey(
  masterKeyBase64: string,
): SensitiveCrypto {
  return createSensitiveCrypto(localKeyProviderFromMasterKey(masterKeyBase64));
}

/** Encrypt backup-codes payload via KeyProvider envelope + AAD. */
export async function encryptBackupCodes(
  masterKeyBase64: string,
  plaintext: string,
): Promise<string> {
  const crypto = sensitiveCryptoFromMasterKey(masterKeyBase64);
  return crypto.encrypt(plaintext, BACKUP_CODES_REF);
}

/** Decrypt backup-codes payload produced by encryptBackupCodes / store. */
export async function decryptBackupCodes(
  masterKeyBase64: string,
  ciphertext: string,
): Promise<string> {
  const crypto = sensitiveCryptoFromMasterKey(masterKeyBase64);
  return crypto.decrypt(ciphertext, BACKUP_CODES_REF);
}

/** Backup-code storage pair for Better Auth twoFactor plugin. */
export function backupCodeStore(provider: KeyProvider) {
  const crypto = createSensitiveCrypto(provider);
  return {
    encrypt: async (token: string) =>
      crypto.encrypt(token, BACKUP_CODES_REF),
    decrypt: async (token: string) =>
      crypto.decrypt(token, BACKUP_CODES_REF),
  };
}
