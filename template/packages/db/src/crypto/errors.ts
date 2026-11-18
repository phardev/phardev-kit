/** Closed error when envelope keyId is not in the provider key map. */
export class UnknownCryptoKeyIdError extends Error {
  readonly code = "CRYPTO_KEY_UNKNOWN";

  constructor(keyId: string) {
    super(`unknown crypto keyId: ${keyId}`);
    this.name = "UnknownCryptoKeyIdError";
  }
}

/** Closed error when AUTH_FIELD_ENCRYPTION_PREVIOUS_KEYS (or siblings) is invalid. */
export class InvalidEncryptionKeysEnvError extends Error {
  readonly code = "CRYPTO_KEYS_ENV_INVALID";

  constructor(message: string) {
    super(message);
    this.name = "InvalidEncryptionKeysEnvError";
  }
}
