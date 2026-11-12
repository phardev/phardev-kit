import {
  createDekCache,
  type DekCacheOptions,
} from "./dek-cache.ts";
import {
  formatEnvelope,
  openWithDek,
  parseEnvelope,
  sealWithDek,
} from "./envelope.ts";
import { fieldAad, type SensitiveFieldRef } from "./field-aad.ts";
import type { KeyProvider } from "./key-provider.ts";
import { resolveDecryptDek, resolveEncryptDek } from "./resolve-dek.ts";
import {
  createSensitiveReadCollector,
  type SensitiveReadCollector,
  type SensitiveReadSummary,
} from "./sensitive-read-collector.ts";

export type SensitiveCryptoOptions = {
  cache?: DekCacheOptions;
  reads?: SensitiveReadCollector;
};

export type SensitiveCrypto = {
  encrypt(plaintext: string, ref: SensitiveFieldRef): Promise<string>;
  decrypt(ciphertext: string, ref: SensitiveFieldRef): Promise<string>;
  drainSensitiveReads(): SensitiveReadSummary;
};

/**
 * Envelope encrypt/decrypt for `sensible` columns.
 * Business code only sees plaintext; ciphertext stays in helpers.
 */
export function createSensitiveCrypto(
  provider: KeyProvider,
  opts: SensitiveCryptoOptions = {},
): SensitiveCrypto {
  const cache = createDekCache(opts.cache);
  const reads = opts.reads ?? createSensitiveReadCollector();

  return {
    async encrypt(plaintext, ref) {
      const aad = fieldAad(ref);
      const { keyId, dek, wrappedDek } = await resolveEncryptDek(
        provider,
        cache,
      );
      return formatEnvelope({
        keyId,
        wrappedDek,
        payload: sealWithDek(dek, plaintext, aad),
      });
    },
    async decrypt(ciphertext, ref) {
      const aad = fieldAad(ref);
      const parsed = parseEnvelope(ciphertext);
      const dek = await resolveDecryptDek(
        provider,
        cache,
        parsed.keyId,
        parsed.wrappedDek,
      );
      const plain = openWithDek(dek, parsed.payload, aad);
      reads.record(ref);
      return plain;
    },
    drainSensitiveReads: () => reads.drain(),
  };
}
