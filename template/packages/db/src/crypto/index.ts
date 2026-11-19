export {
  createAwsKmsKeyProvider,
  type AwsKmsKeyProviderOptions,
  type KmsClient,
} from "./aws-kms-key-provider.ts";
export {
  AES_GCM_IV_LEN,
  AES_GCM_TAG_LEN,
  aesGcmOpen,
  aesGcmSeal,
} from "./aes-gcm.ts";
export {
  createDekCache,
  wrappedDekCacheKey,
  type CachedEncryptDek,
  type DekCache,
  type DekCacheOptions,
} from "./dek-cache.ts";
export {
  InvalidEncryptionKeysEnvError,
  UnknownCryptoKeyIdError,
} from "./errors.ts";
export {
  ENVELOPE_PREFIX,
  formatEnvelope,
  openWithDek,
  parseEnvelope,
  sealWithDek,
  type ParsedEnvelope,
} from "./envelope.ts";
export { fieldAad, type SensitiveFieldRef } from "./field-aad.ts";
export type { KeyProvider, WrappedDataKey } from "./key-provider.ts";
export {
  createLocalKeyProvider,
  type LocalKeyProviderOptions,
} from "./local-key-provider.ts";
export {
  localKeyProviderFromEnv,
  type LocalKeysFromEnvInput,
} from "./local-keys-from-env.ts";
export {
  encryptionKeysEnvSchema,
  keyProviderFromEncryptionKeysEnv,
  keyProviderFromEnvSource,
  loadEncryptionKeysFromEnv,
  type EncryptionKeysEnv,
} from "./encryption-keys-env.ts";
export {
  generateMasterKeyBase64,
  parseMasterKeyBase64,
} from "./master-key.ts";
export {
  DEFAULT_LOCAL_KEY_ID,
  parsePreviousKeysEnv,
  resolveCurrentKeyId,
} from "./previous-keys.ts";
export { createEnvelopeCrypto } from "./envelope-crypto.ts";
export {
  createSensitiveCrypto,
  type SensitiveCrypto,
  type SensitiveCryptoOptions,
} from "./sensitive-crypto.ts";
export {
  createSensitiveReadCollector,
  type SensitiveColumnKey,
  type SensitiveReadCollector,
  type SensitiveReadSummary,
} from "./sensitive-read-collector.ts";
export {
  runReencryptBatch,
  type ReencryptBatchResult,
  type RunReencryptBatchOptions,
} from "./reencrypt-job.ts";
export {
  AUTH_BACKUP_REENCRYPT_TARGET,
  WORKER_REENCRYPT_TARGETS,
  assertSqlIdent,
  type ReencryptTarget,
} from "./reencrypt-targets.ts";
