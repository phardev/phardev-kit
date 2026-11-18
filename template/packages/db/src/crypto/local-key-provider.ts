import { aesGcmOpen, aesGcmSeal } from "./aes-gcm.ts";
import { UnknownCryptoKeyIdError } from "./errors.ts";
import type { KeyProvider } from "./key-provider.ts";

const DEK_LEN = 32;

export type LocalKeyProviderOptions = {
  /** keyId → raw 32-byte master key (already parsed). */
  keys: Readonly<Record<string, Uint8Array>>;
  currentKeyId: string;
};

function assertDek(dek: Uint8Array): void {
  if (dek.byteLength !== DEK_LEN) {
    throw new Error(`data key must be ${DEK_LEN} bytes`);
  }
}

function requireMaster(
  keyId: string,
  key: Uint8Array | undefined,
): Uint8Array {
  if (!key || key.byteLength !== DEK_LEN) {
    throw new UnknownCryptoKeyIdError(keyId);
  }
  return key;
}

/** AES-GCM wrap of DEKs with a local master key (no passphrase KDF). */
export function createLocalKeyProvider(
  opts: LocalKeyProviderOptions,
): KeyProvider {
  requireMaster(opts.currentKeyId, opts.keys[opts.currentKeyId]);
  for (const [id, key] of Object.entries(opts.keys)) {
    requireMaster(id, key);
  }

  return {
    currentKeyId: () => opts.currentKeyId,
    async wrapDataKey(plaintextDek) {
      assertDek(plaintextDek);
      const master = requireMaster(
        opts.currentKeyId,
        opts.keys[opts.currentKeyId],
      );
      return {
        keyId: opts.currentKeyId,
        wrappedDek: aesGcmSeal(master, plaintextDek),
      };
    },
    async unwrapDataKey(keyId, wrappedDek) {
      const master = requireMaster(keyId, opts.keys[keyId]);
      return aesGcmOpen(master, wrappedDek);
    },
  };
}
