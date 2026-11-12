import type { KeyProvider } from "./key-provider.ts";

/** Minimal KMS surface — real AWS client wired at Lot 8. */
export type KmsClient = {
  encrypt(input: {
    KeyId: string;
    Plaintext: Uint8Array;
  }): Promise<{ CiphertextBlob: Uint8Array; KeyId?: string }>;
  decrypt(input: {
    CiphertextBlob: Uint8Array;
  }): Promise<{ Plaintext: Uint8Array; KeyId?: string }>;
};

export type AwsKmsKeyProviderOptions = {
  client: KmsClient;
  /** KMS key id / ARN used for wrap (stored as envelope keyId). */
  keyId: string;
};

/** Envelope wrap via injectible KMS client (fake in tests). */
export function createAwsKmsKeyProvider(
  opts: AwsKmsKeyProviderOptions,
): KeyProvider {
  return {
    currentKeyId: () => opts.keyId,
    async wrapDataKey(plaintextDek) {
      const out = await opts.client.encrypt({
        KeyId: opts.keyId,
        Plaintext: plaintextDek,
      });
      return {
        keyId: out.KeyId ?? opts.keyId,
        wrappedDek: out.CiphertextBlob,
      };
    },
    async unwrapDataKey(_keyId, wrappedDek) {
      const out = await opts.client.decrypt({ CiphertextBlob: wrappedDek });
      return out.Plaintext;
    },
  };
}
