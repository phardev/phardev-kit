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
import type {
  SensitiveReadCollector,
  SensitiveReadSummary,
} from "./sensitive-read-collector.ts";

export type SensitiveCryptoOptions = {
  cache?: DekCacheOptions;
  /** Required — decrypt is only allowed when reads are audited. */
  reads: SensitiveReadCollector;
};

export type SensitiveCrypto = {
  encrypt(plaintext: string, ref: SensitiveFieldRef): Promise<string>;
  decrypt(ciphertext: string, ref: SensitiveFieldRef): Promise<string>;
  drainSensitiveReads(): SensitiveReadSummary;
};

/**
 * Envelope crypto for `sensible` columns.
 * `reads` is mandatory so decrypt cannot run outside an action collector.
 */
export function createSensitiveCrypto(
  provider: KeyProvider,
  opts: SensitiveCryptoOptions,
): SensitiveCrypto {
  if (!opts.reads) {
    throw new Error(
      "createSensitiveCrypto: reads collector is required for decrypt auditing",
    );
  }
  const cache = createDekCache(opts.cache);
  const reads = opts.reads;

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
